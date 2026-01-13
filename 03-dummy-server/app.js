import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/hello", async (req, res) => {
  const num = req.query.num;

  if (!num || isNaN(Number(num))) {
    return res.status(400).json({ error: "Please provide a valid ?num parameter" });
  }

  res.send(`Hello ${num} from backend`);
});

app.use("/", (req, res) => {
  res.send("Hello from backend!");
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`✅ Backend server running on http://localhost:${PORT}`);
});
