import Database from "better-sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, "..", "data", "quizzes.db");

import fs from "node:fs";
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS quiz_sets (
    id TEXT PRIMARY KEY,
    topic TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    quiz_type TEXT NOT NULL,
    num_questions INTEGER NOT NULL,
    questions_json TEXT NOT NULL,
    agent_trace_json TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS attempts (
    id TEXT PRIMARY KEY,
    set_id TEXT NOT NULL REFERENCES quiz_sets(id) ON DELETE CASCADE,
    answers_json TEXT NOT NULL,
    score INTEGER NOT NULL,
    total INTEGER NOT NULL,
    insights_json TEXT,
    completed_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Migration for databases created before the insights feature
try {
  db.exec(`ALTER TABLE attempts ADD COLUMN insights_json TEXT`);
} catch {
  /* column already exists */
}

export function insertQuizSet(set) {
  db.prepare(
    `INSERT INTO quiz_sets (id, topic, difficulty, quiz_type, num_questions, questions_json, agent_trace_json)
     VALUES (@id, @topic, @difficulty, @quizType, @numQuestions, @questionsJson, @agentTraceJson)`
  ).run(set);
}

export function listQuizSets() {
  const rows = db
    .prepare(
      `SELECT s.id, s.topic, s.difficulty, s.quiz_type, s.num_questions, s.created_at,
              (SELECT COUNT(*) FROM attempts a WHERE a.set_id = s.id) AS attempt_count,
              (SELECT a.score FROM attempts a WHERE a.set_id = s.id ORDER BY a.completed_at DESC LIMIT 1) AS last_score,
              (SELECT a.total FROM attempts a WHERE a.set_id = s.id ORDER BY a.completed_at DESC LIMIT 1) AS last_total
       FROM quiz_sets s
       ORDER BY s.created_at DESC`
    )
    .all();
  return rows.map((r) => ({
    id: r.id,
    topic: r.topic,
    difficulty: r.difficulty,
    quizType: r.quiz_type,
    numQuestions: r.num_questions,
    createdAt: r.created_at,
    attemptCount: r.attempt_count,
    lastScore: r.last_score,
    lastTotal: r.last_total,
  }));
}

export function getQuizSet(id) {
  const row = db.prepare(`SELECT * FROM quiz_sets WHERE id = ?`).get(id);
  if (!row) return null;
  return {
    id: row.id,
    topic: row.topic,
    difficulty: row.difficulty,
    quizType: row.quiz_type,
    numQuestions: row.num_questions,
    questions: JSON.parse(row.questions_json),
    agentTrace: row.agent_trace_json ? JSON.parse(row.agent_trace_json) : [],
    createdAt: row.created_at,
  };
}

export function deleteQuizSet(id) {
  db.prepare(`DELETE FROM attempts WHERE set_id = ?`).run(id);
  const info = db.prepare(`DELETE FROM quiz_sets WHERE id = ?`).run(id);
  return info.changes > 0;
}

export function insertAttempt(attempt) {
  db.prepare(
    `INSERT INTO attempts (id, set_id, answers_json, score, total)
     VALUES (@id, @setId, @answersJson, @score, @total)`
  ).run(attempt);
}

export function listAttempts(setId) {
  return db
    .prepare(
      `SELECT id, set_id, answers_json, score, total, insights_json, completed_at
       FROM attempts WHERE set_id = ? ORDER BY completed_at DESC`
    )
    .all(setId)
    .map(rowToAttempt);
}

export function getAttempt(attemptId) {
  const r = db
    .prepare(
      `SELECT id, set_id, answers_json, score, total, insights_json, completed_at
       FROM attempts WHERE id = ?`
    )
    .get(attemptId);
  return r ? rowToAttempt(r) : null;
}

export function saveAttemptInsights(attemptId, insights) {
  db.prepare(`UPDATE attempts SET insights_json = ? WHERE id = ?`).run(
    JSON.stringify(insights),
    attemptId
  );
}

function rowToAttempt(r) {
  return {
    id: r.id,
    setId: r.set_id,
    answers: JSON.parse(r.answers_json),
    score: r.score,
    total: r.total,
    insights: r.insights_json ? JSON.parse(r.insights_json) : null,
    completedAt: r.completed_at,
  };
}
