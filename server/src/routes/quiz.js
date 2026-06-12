import { Router } from "express";
import crypto from "node:crypto";
import { Orchestrator } from "../agents/orchestrator.js";
import { InsightAgent } from "../agents/insightAgent.js";
import {
  insertQuizSet,
  listQuizSets,
  getQuizSet,
  deleteQuizSet,
  insertAttempt,
  listAttempts,
  getAttempt,
  saveAttemptInsights,
} from "../db.js";

const router = Router();
const orchestrator = new Orchestrator();
const insightAgent = new InsightAgent();

const TOPICS = ["React", "JavaScript", "TypeScript"];
const DIFFICULTIES = ["medium", "hard", "very hard"];
const QUIZ_TYPES = ["conceptual", "code", "mixed"];

/** POST /api/quizzes — run the agent pipeline and persist the set */
router.post("/", async (req, res) => {
  try {
    const { topic, difficulty, quizType } = req.body || {};
    let numQuestions = Number(req.body?.numQuestions);

    if (!TOPICS.includes(topic)) return res.status(400).json({ error: `topic must be one of ${TOPICS.join(", ")}` });
    if (!DIFFICULTIES.includes(difficulty)) return res.status(400).json({ error: `difficulty must be one of ${DIFFICULTIES.join(", ")}` });
    if (!QUIZ_TYPES.includes(quizType)) return res.status(400).json({ error: `quizType must be one of ${QUIZ_TYPES.join(", ")}` });
    if (!Number.isInteger(numQuestions) || numQuestions < 3 || numQuestions > 25) {
      return res.status(400).json({ error: "numQuestions must be an integer between 3 and 25" });
    }

    const { questions, trace } = await orchestrator.buildQuiz({ topic, difficulty, quizType, numQuestions });

    const id = crypto.randomUUID();
    insertQuizSet({
      id,
      topic,
      difficulty,
      quizType,
      numQuestions: questions.length,
      questionsJson: JSON.stringify(questions),
      agentTraceJson: JSON.stringify(trace),
    });

    res.json(getQuizSet(id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || "Quiz generation failed" });
  }
});

/** GET /api/quizzes — library of saved sets */
router.get("/", (_req, res) => {
  res.json(listQuizSets());
});

/** GET /api/quizzes/:id — full set including questions & solutions */
router.get("/:id", (req, res) => {
  const set = getQuizSet(req.params.id);
  if (!set) return res.status(404).json({ error: "Quiz set not found" });
  res.json(set);
});

/** DELETE /api/quizzes/:id */
router.delete("/:id", (req, res) => {
  const ok = deleteQuizSet(req.params.id);
  if (!ok) return res.status(404).json({ error: "Quiz set not found" });
  res.json({ deleted: true });
});

/** POST /api/quizzes/:id/attempts — submit answers, get scored result */
router.post("/:id/attempts", (req, res) => {
  const set = getQuizSet(req.params.id);
  if (!set) return res.status(404).json({ error: "Quiz set not found" });

  const answers = req.body?.answers;
  if (!Array.isArray(answers) || answers.length !== set.questions.length) {
    return res.status(400).json({ error: "answers must be an array matching the question count (use null for skipped)" });
  }

  let score = 0;
  const detail = set.questions.map((q, i) => {
    const selected = Number.isInteger(answers[i]) ? answers[i] : null;
    const correct = selected === q.correctIndex;
    if (correct) score++;
    return { questionId: q.id, selected, correct };
  });

  const attempt = {
    id: crypto.randomUUID(),
    setId: set.id,
    answersJson: JSON.stringify(answers),
    score,
    total: set.questions.length,
  };
  insertAttempt(attempt);

  res.json({ attemptId: attempt.id, score, total: attempt.total, detail });
});

/** GET /api/quizzes/:id/attempts — attempt history for a set */
router.get("/:id/attempts", (req, res) => {
  res.json(listAttempts(req.params.id));
});

/**
 * POST /api/quizzes/:id/attempts/:attemptId/insights
 * Runs InsightAgent on a completed attempt: weak-area diagnosis,
 * recommendations and study resources. Cached — returns the stored
 * insights if they were already generated.
 */
router.post("/:id/attempts/:attemptId/insights", async (req, res) => {
  try {
    const set = getQuizSet(req.params.id);
    if (!set) return res.status(404).json({ error: "Quiz set not found" });

    const attempt = getAttempt(req.params.attemptId);
    if (!attempt || attempt.setId !== set.id) {
      return res.status(404).json({ error: "Attempt not found for this quiz set" });
    }

    if (attempt.insights) return res.json(attempt.insights);

    const insights = await insightAgent.analyze({
      topic: set.topic,
      difficulty: set.difficulty,
      quizType: set.quizType,
      questions: set.questions,
      answers: attempt.answers,
      score: attempt.score,
    });

    saveAttemptInsights(attempt.id, insights);
    res.json(insights);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || "Insight generation failed" });
  }
});

export default router;
