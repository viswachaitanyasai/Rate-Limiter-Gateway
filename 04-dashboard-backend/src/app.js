import express from "express";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();

import { connectRedis } from "./config/redis.js";
import { createApiKey, listApiKeys, updateApiKey, getUsage } from "./controllers/apiKeys.js";

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 9090;

await connectRedis();

// Routes
app.post("/api-keys", createApiKey);          // create key
app.get("/api-keys", listApiKeys);            // list keys
app.put("/api-keys/:apiKey", updateApiKey);   // update plan/limits
app.get("/usage/:apiKey", getUsage);          // get realtime usage + recent minute history

app.get("/", (req, res) => res.send("hello from Dashboard backend"));

app.listen(PORT, () => {
  console.log(`✅ Dashboard backend running on http://localhost:${PORT}`);
});
