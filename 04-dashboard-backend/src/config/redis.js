import { createClient } from "redis";
import dotenv from "dotenv";
dotenv.config();

const redisClient = createClient({ url: process.env.REDIS_URL || "redis://localhost:6379" });

redisClient.on("error", (err) => console.error("Redis error", err));

let connected = false;
export async function connectRedis() {
  if (!connected) {
    await redisClient.connect();
    connected = true;
  }
}

export { redisClient };
