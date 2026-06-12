import crypto from "node:crypto";
import { PlannerAgent } from "./plannerAgent.js";
import { GeneratorAgent } from "./generatorAgent.js";
import { ReviewerAgent } from "./reviewerAgent.js";

/**
 * Orchestrator — coordinates the agentic pipeline:
 *
 *   PlannerAgent  →  GeneratorAgent  →  ReviewerAgent
 *   (blueprint)      (draft MCQs)       (verify & fix)
 *
 * Returns the final question list plus a trace of what each agent did,
 * which the UI shows so the pipeline is transparent to the user.
 */
export class Orchestrator {
  constructor() {
    this.planner = new PlannerAgent();
    this.generator = new GeneratorAgent();
    this.reviewer = new ReviewerAgent();
  }

  async buildQuiz({ topic, difficulty, quizType, numQuestions }) {
    const trace = [];
    const t0 = Date.now();

    // 1. Plan
    const blueprint = await this.planner.plan({ topic, difficulty, quizType, numQuestions });
    trace.push({
      agent: "PlannerAgent",
      detail: blueprint.summary,
      subtopics: blueprint.items.map((i) => i.subtopic),
      ms: Date.now() - t0,
    });

    // 2. Generate
    const t1 = Date.now();
    const drafts = await this.generator.generate({ topic, difficulty, items: blueprint.items });
    trace.push({
      agent: "GeneratorAgent",
      detail: `Drafted ${drafts.length} questions in batches of 5.`,
      ms: Date.now() - t1,
    });

    // 3. Review
    const t2 = Date.now();
    const { fixedCount, questions } = await this.reviewer.review({ topic, difficulty, questions: drafts });
    trace.push({
      agent: "ReviewerAgent",
      detail:
        fixedCount > 0
          ? `Verified all questions; corrected ${fixedCount}.`
          : "Verified all questions; no corrections needed.",
      ms: Date.now() - t2,
    });

    const finalQuestions = questions
      .map((q, idx) => normalizeQuestion(q, idx))
      .filter(Boolean)
      .slice(0, numQuestions);

    if (finalQuestions.length === 0) {
      throw new Error("Agent pipeline produced no valid questions. Please try again.");
    }

    return { questions: finalQuestions, trace };
  }
}

function normalizeQuestion(q, idx) {
  if (!q || typeof q.question !== "string") return null;
  const options = Array.isArray(q.options) ? q.options.map(String).slice(0, 4) : [];
  if (options.length !== 4) return null;
  let correctIndex = Number(q.correctIndex);
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) correctIndex = 0;
  return {
    id: crypto.randomUUID(),
    number: idx + 1,
    format: q.format === "code_snippet" ? "code_snippet" : "conceptual",
    subtopic: String(q.subtopic || "General"),
    question: q.question.trim(),
    code: q.code ? String(q.code) : null,
    options,
    correctIndex,
    explanation: String(q.explanation || "").trim(),
  };
}
