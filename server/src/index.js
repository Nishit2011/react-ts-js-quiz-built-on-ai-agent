import "dotenv/config";
import express from "express";
import cors from "cors";
import quizRouter from "./routes/quiz.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    apiKeyConfigured: Boolean(
      process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_API_KEY.includes("your-key-here")
    ),
  });
});

app.use("/api/quizzes", quizRouter);

const PORT = process.env.PORT || 8787;
app.listen(PORT, () => {
  console.log(`Quiz Agent Studio server running at http://localhost:${PORT}`);
});
