import { v4 as uuidv4 } from "uuid";
import pool from "../config/db.js";
import { redisClient } from "../config/redis.js";
import { getLimitsForPlan } from "../utils/limits.js";

/**
 * POST /api-keys
 * body: { plan }  (plan optional, default 'basic')
 * Returns: created record
 */
export async function createApiKey(req, res) {
  try {
    let { plan } = req.body;
    plan = plan || "basic";

    const limits = getLimitsForPlan(plan);
    const apiKey = uuidv4();

    // Insert only api_key, plan, and limits
    const [result] = await pool.query(
      `INSERT INTO api_keys (api_key, plan, limit_per_minute, limit_per_day)
       VALUES (?, ?, ?, ?)`,
      [apiKey, plan, limits.limit_per_minute, limits.limit_per_day]
    );

    // Cache in Redis for gateway
    const cfgKey = `keycfg:${apiKey}`;
    await redisClient.hSet(cfgKey, {
      limit_per_minute: String(limits.limit_per_minute),
      limit_per_day: String(limits.limit_per_day),
      plan: plan
    });
    await redisClient.expire(cfgKey, Number(process.env.CACHE_TTL_SECONDS || 300));

    // Return the new key
    return res.status(201).json({
      id: result.insertId,
      api_key: apiKey,
      plan,
      limit_per_minute: limits.limit_per_minute,
      limit_per_day: limits.limit_per_day,
      created_at: new Date().toISOString()
    });
  } catch (err) {
    console.error("createApiKey err", err);
    return res.status(500).json({ error: "internal error" });
  }
}


/**
 * GET /api-keys
 * list all keys (pagination optional)
 */
export async function listApiKeys(req, res) {
  try {
    const [rows] = await pool.query(`SELECT id, api_key, plan, limit_per_minute, limit_per_day, created_at FROM api_keys ORDER BY id DESC LIMIT 100`);
    return res.json(rows);
  } catch (err) {
    console.error("listApiKeys err", err);
    return res.status(500).json({ error: "internal error" });
  }
}

/**
 * PUT /api-keys/:apiKey
 * body: { plan?, limit_per_minute?, limit_per_day? } - update persisted and cached config
 */
export async function updateApiKey(req, res) {
  try {
    const { apiKey } = req.params;
    const { plan, limit_per_minute, limit_per_day } = req.body;

    // fetch existing
    const [rows] = await pool.query("SELECT id FROM api_keys WHERE api_key = ?", [apiKey]);
    if (!rows.length) return res.status(404).json({ error: "api key not found" });

    // Build update
    const updates = [];
    const params = [];
    if (plan) { updates.push("plan = ?"); params.push(plan); }
    if (limit_per_minute !== undefined) { updates.push("limit_per_minute = ?"); params.push(limit_per_minute); }
    if (limit_per_day !== undefined) { updates.push("limit_per_day = ?"); params.push(limit_per_day); }

    if (updates.length) {
      params.push(apiKey);
      const sql = `UPDATE api_keys SET ${updates.join(", ")} WHERE api_key = ?`;
      await pool.query(sql, params);
    }

    // update redis cache if exists (or set new)
    const cfgKey = `keycfg:${apiKey}`;
    const toSet = {};
    if (limit_per_minute !== undefined) toSet.limit_per_minute = String(limit_per_minute);
    if (limit_per_day !== undefined) toSet.limit_per_day = String(limit_per_day);
    if (plan) toSet.plan = plan;
    if (Object.keys(toSet).length) {
      await redisClient.hSet(cfgKey, toSet);
      await redisClient.expire(cfgKey, Number(process.env.CACHE_TTL_SECONDS || 300));
    }

    return res.json({ ok: true });
  } catch (err) {
    console.error("updateApiKey err", err);
    return res.status(500).json({ error: "internal error" });
  }
}

/**
 * GET /usage/:apiKey
 * Returns:
 *  - cached limits
 *  - current minute count
 *  - current day count
 *  - recent minute history (last N minute buckets)
 */
export async function getUsage(req, res) {
  try {
    const { apiKey } = req.params;

    // 1) load limits from cache or DB
    const cfgKey = `keycfg:${apiKey}`;
    let cfg = await redisClient.hGetAll(cfgKey);
    if (!cfg || Object.keys(cfg).length === 0) {
      // fallback to DB
      const [rows] = await pool.query("SELECT api_key, plan, limit_per_minute, limit_per_day FROM api_keys WHERE api_key = ?", [apiKey]);
      if (!rows.length) return res.status(404).json({ error: "api key not found" });
      cfg = {
        plan: rows[0].plan,
        limit_per_minute: String(rows[0].limit_per_minute),
        limit_per_day: String(rows[0].limit_per_day)
      };
      // cache
      await redisClient.hSet(cfgKey, cfg);
      await redisClient.expire(cfgKey, Number(process.env.CACHE_TTL_SECONDS || 300));
    }

    const now = new Date();
    // minute window format used by gateway: YYYYMMDDHHMM
    const minuteWindow = now.toISOString().slice(0,16).replace(/[:T-]/g,'');
    const dayWindow = now.toISOString().slice(0,10).replace(/-/g,'');

    const minuteKey = `rate:${apiKey}:min:${minuteWindow}`;
    const dayKey = `rate:${apiKey}:day:${dayWindow}`;

    // read current counts
    const [minuteCountRaw, dayCountRaw] = await Promise.all([
      redisClient.get(minuteKey),
      redisClient.get(dayKey)
    ]);
    const minuteCount = minuteCountRaw ? Number(minuteCountRaw) : 0;
    const dayCount = dayCountRaw ? Number(dayCountRaw) : 0;

    // // For recent-minute history: scan keys rate:<apiKey>:min:* and pick last N
    // const recent = [];
    // const N = 12; // last 12 minutes
    // // Use SCAN to find keys (non-blocking)
    // const pattern = `rate:${apiKey}:min:*`;
    // let cursor = 0;
    // const found = [];
    // do {
    //   const reply = await redisClient.scan(cursor, { MATCH: pattern, COUNT: 1000 });
    //   cursor = Number(reply.cursor);
    //   for (const k of reply.keys) found.push(k);
    // } while (cursor !== 0 && found.length < 5000); // safety limit

    // // extract minute suffix and value
    // for (const k of found) {
    //   const parts = k.split(':');
    //   const suffix = parts[parts.length - 1]; // YYYYMMDDHHMM
    //   found; // no-op to satisfy linter-like usage
    //   // we'll fetch values in bulk later
    // }

    // // fetch last N values sorted by key suffix descending
    // const suffixes = found.map(k => k.split(':').pop()).sort().reverse().slice(0, N);
    // if (suffixes.length) {
    //   const keysToGet = suffixes.map(s => `rate:${apiKey}:min:${s}`);
    //   const vals = await redisClient.mGet(keysToGet);
    //   for (let i = 0; i < suffixes.length; i++) {
    //     recent.push({ window: suffixes[i], count: Number(vals[i] || 0) });
    //   }
    // }

    return res.json({
      apiKey,
      limits: {
        plan: cfg.plan,
        limit_per_minute: Number(cfg.limit_per_minute),
        limit_per_day: Number(cfg.limit_per_day)
      },
      current: {
        minuteCount,
        dayCount,
        minuteKey,
        dayKey
      },
      // recent
    });

  } catch (err) {
    console.error("getUsage err", err);
    return res.status(500).json({ error: "internal error" });
  }
}
