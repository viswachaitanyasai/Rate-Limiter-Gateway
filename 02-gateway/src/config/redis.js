import { createClient } from 'redis';
import dotenv from 'dotenv';
dotenv.config();


const client = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });


client.on('error', (err) => console.error('Redis Client Error', err));


let connected = false;
async function connect() {
    if (!connected) {
        await client.connect();
        connected = true;
    }
}


export { client as redisClient, connect as connectRedis };