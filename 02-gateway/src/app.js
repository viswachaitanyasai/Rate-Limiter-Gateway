import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectRedis } from './config/redis.js';
import rateLimiter from './middleware/rateLimiter.js';
import fetch from 'node-fetch';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 8080;
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';

// connect to redis before starting
await connectRedis();
console.log('✅ Connected to Redis');

// basic route: proxy all /api/* to backend after rate limiting
app.use('/api', rateLimiter(), async (req, res) => {
    try {
        const targetUrl = `${BACKEND_URL}${req.originalUrl.replace(/^\/api/, '')}`;

        const headers = { ...req.headers };
        delete headers.host; // avoid backend confusion

        const fetchOptions = {
            method: req.method,
            headers,
            redirect: 'manual'
        };

        if (req.method !== 'GET' && req.method !== 'HEAD') {
            fetchOptions.body = JSON.stringify(req.body);
            if (!fetchOptions.headers['content-type']) fetchOptions.headers['content-type'] = 'application/json';
        }

        const upstream = await fetch(targetUrl, fetchOptions);
        const text = await upstream.text();

        // forward status and body
        res.status(upstream.status).send(text);
    } catch (e) {
        console.error('Proxy error', e);
        res.status(502).json({ error: 'Bad Gateway' });
    }
});

// lightweight test root
app.get('/', (req, res) => res.json({ message: 'Gateway alive' }));

app.listen(PORT, () => {
    console.log(`✅ Gateway running on http://localhost:${PORT}`);
});