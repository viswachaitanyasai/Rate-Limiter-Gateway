import { redisClient } from '../config/redis.js';
import pool from '../config/db.js';

// Lua script that atomically increments minute/day counters, sets TTLs, and checks limits
const rateLua = `
    local mkey = ARGV[1]
    local mttl = tonumber(ARGV[2])
    local dkey = ARGV[3]
    local dttl = tonumber(ARGV[4])
    local mlimit = tonumber(ARGV[5])
    local dlimit = tonumber(ARGV[6])
    
    local mcount = tonumber(redis.call('INCR', mkey))
    if mcount == 1 then
      redis.call('EXPIRE', mkey, mttl)
    end
    
    local dcount = tonumber(redis.call('INCR', dkey))
    if dcount == 1 then
      redis.call('EXPIRE', dkey, dttl)
    end
    
    local allowed = 1
    if mcount > mlimit or dcount > dlimit then
      allowed = 0
    end
    
    return { allowed, mcount, dcount }`;

let scriptSha = null;

async function loadScript() {
    if (!scriptSha) {
        scriptSha = await redisClient.scriptLoad(rateLua);
    }
}

async function getKeyConfig(apiKey) {
    const cfgKey = `keycfg:${apiKey}`;
    const cached = await redisClient.hGetAll(cfgKey);
    if (cached && Object.keys(cached).length) {
        return {
            limit_per_minute: parseInt(cached.limit_per_minute, 10),
            limit_per_day: parseInt(cached.limit_per_day, 10),
            plan: cached.plan
        };
    }

    const [rows] = await pool.query('SELECT api_key, plan, limit_per_minute, limit_per_day FROM api_keys WHERE api_key = ?', [apiKey]);
    if (!rows.length) return null;
    const row = rows[0];

    await redisClient.hSet(cfgKey, {
        limit_per_minute: row.limit_per_minute,
        limit_per_day: row.limit_per_day,
        plan: row.plan
    });
    await redisClient.expire(cfgKey, 300); // cache for 5 minutes

    return {
        limit_per_minute: row.limit_per_minute,
        limit_per_day: row.limit_per_day,
        plan: row.plan
    };
}

export default function rateLimiter() {
    // ensure script loaded
    loadScript().catch((e) => console.error('Failed to load lua script', e));

    return async (req, res, next) => {
        try {
            const apiKey = req.header('x-api-key');
            if (!apiKey) return res.status(401).json({ error: 'API key required' });

            const cfg = await getKeyConfig(apiKey);
            if (!cfg) return res.status(403).json({ error: 'Invalid API key' });

            const now = new Date();
            const minuteWindow = now.toISOString().slice(0, 16).replace(/[:T-]/g, ''); // YYYYMMDDHHMM
            const dayWindow = now.toISOString().slice(0, 10).replace(/-/g, ''); // YYYYMMDD

            const minuteKey = `rate:${apiKey}:min:${minuteWindow}`;
            const dayKey = `rate:${apiKey}:day:${dayWindow}`;

            const mttl = 60; // seconds
            const dttl = 86400; // seconds

            // call the loaded lua script
            const resLua = await redisClient.evalSha(scriptSha, {
                keys: [],
                arguments: [minuteKey, String(mttl), dayKey, String(dttl), String(cfg.limit_per_minute), String(cfg.limit_per_day)]
            });

            // resLua is an array: [allowed, mcount, dcount]
            const allowed = Number(resLua[0]) === 1;
            const minuteCount = Number(resLua[1]);
            const dayCount = Number(resLua[2]);

            // set rate limit headers
            res.setHeader('X-RateLimit-Limit-Minute', String(cfg.limit_per_minute));
            res.setHeader('X-RateLimit-Remaining-Minute', String(Math.max(0, cfg.limit_per_minute - minuteCount)));
            res.setHeader('X-RateLimit-Limit-Day', String(cfg.limit_per_day));
            res.setHeader('X-RateLimit-Remaining-Day', String(Math.max(0, cfg.limit_per_day - dayCount)));

            if (!allowed) {
                const retryAfter = 60 - now.getSeconds();
                res.setHeader('Retry-After', String(retryAfter));
                return res.status(429).json({ error: 'Too Many Requests', retryAfter });
            }

            // publish a lightweight update for dashboard (optional)
            try {
                await redisClient.publish('usage_updates', JSON.stringify({ apiKey, minuteCount, dayCount }));
            } catch (e) {
                // ignore pub errors
            }

            // attach to request
            req.rateLimit = { apiKey, minuteCount, dayCount, limits: cfg };

            next();
        } catch (err) {
            console.error('Rate limiter error', err);
            // fail-open: allow request if Redis/MySQL fail
            next();
        }
    };
}