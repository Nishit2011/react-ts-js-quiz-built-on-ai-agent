# Quiz Agent Studio

A local interview-prep quiz app built on an **AI agentic framework**. Three specialised agents collaborate over the Claude API to build every quiz:

```
PlannerAgent ──► GeneratorAgent ──► ReviewerAgent ──► InsightAgent
 (blueprint)      (draft MCQs)       (verify & fix)    (coach: weak areas)
```

- **Topics:** React, JavaScript, TypeScript
- **Difficulty:** medium · hard · very hard
- **Quiz types:** Conceptual · Code snippet · Mixed
- **Question count:** adjustable, 3–25 per quiz
- **Persistence:** every generated quiz is saved as a Set in SQLite, with full attempt history — retake any set, or open its solutions and explanations
- **After submitting:** score, per-question verdict, the correct answer for every question, and a teaching explanation (why the answer is right and why the distractors are wrong)
- **Insights:** on any completed attempt, InsightAgent analyzes which answers were missed (and which distractors were picked) to diagnose weak areas, give concrete recommendations on how to strengthen each, suggest study resources, and lay out an ordered study plan. Insights are saved with the attempt and shown again when reviewing the set from the Library

## Tech stack

| Layer    | Stack |
|----------|-------|
| Frontend | React 18 + TypeScript + Vite |
| Backend  | Node.js (ES modules) + Express |
| Agents   | Claude API (`claude-sonnet-4-6` by default) via plain `fetch` — no SDK needed |
| Database | SQLite via `better-sqlite3` (file at `server/data/quizzes.db`) |

## Prerequisites

- Node.js **18.17+** (uses native `fetch` and `node --watch`)
- An Anthropic API key — create one at https://console.anthropic.com

## Setup

```bash
# 1. From the project root, install everything
npm run install-all

# 2. Configure the API key
cp server/.env.example server/.env
#    then edit server/.env and paste your real key

# 3. Run both server and client
npm run dev
```

- Client: http://localhost:5173
- Server: http://localhost:8787 (the Vite dev server proxies `/api` to it)

Prefer separate terminals? `npm run dev:server` and `npm run dev:client`.

## How it works

1. **PlannerAgent** receives your topic / difficulty / type / count and designs a blueprint: distinct subtopics, a format (conceptual or code) per question, and the angle to test.
2. **GeneratorAgent** writes the multiple-choice questions in batches of 5, following the blueprint — 4 options, exactly one correct, plausible distractors, full explanations.
3. **ReviewerAgent** re-checks every draft (mentally executing code samples), fixes anything wrong or ambiguous, and signs off the final set.
4. **InsightAgent** (on demand, from the results page) groups your misses by concept, reads which distractor you picked to identify the misconception, rates severity, and returns recommendations, resources and a study plan — saved with the attempt.
5. The set is saved to SQLite. You take the quiz, submit, and get a scored breakdown with the solution and explanation for every question. The "How this quiz was built" panel on the results page shows the real agent trace.

## API endpoints

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/quizzes` | Run the agent pipeline, save and return a quiz set |
| GET | `/api/quizzes` | List saved sets with attempt summaries |
| GET | `/api/quizzes/:id` | Full set incl. questions, answers, explanations |
| DELETE | `/api/quizzes/:id` | Delete a set and its attempts |
| POST | `/api/quizzes/:id/attempts` | Submit answers, get a scored result |
| GET | `/api/quizzes/:id/attempts` | Attempt history (incl. saved insights) |
| POST | `/api/quizzes/:id/attempts/:attemptId/insights` | Run InsightAgent: weak areas, recommendations, resources |

## Notes

- Generation cost/latency scales with question count; a 25-question "very hard" quiz makes ~11 model calls and can take a minute or two.
- The model can be changed via `ANTHROPIC_MODEL` in `server/.env`.
- The SQLite file is created automatically on first run; delete `server/data/quizzes.db` to reset everything.

## Troubleshooting

- **"ANTHROPIC_API_KEY is not set"** — you skipped step 2, or the server wasn't restarted after editing `.env`.
- **`better-sqlite3` build errors** — make sure you're on a recent Node LTS; prebuilt binaries exist for macOS (incl. Apple Silicon), Windows and Linux.
- **Client loads but generation fails** — check the server terminal; API errors are logged there verbatim.
