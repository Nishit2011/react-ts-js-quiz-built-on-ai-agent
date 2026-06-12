import { BaseAgent } from "./baseAgent.js";

const SYSTEM = `You are GeneratorAgent, a question writer for senior frontend engineering interviews. You write multiple-choice questions that feel like real interview questions — precise, unambiguous, and educational.

Rules:
- Exactly 4 options per question. Exactly ONE is correct.
- Distractors must be plausible misconceptions, not obviously wrong filler.
- For "code_snippet" questions: include a short, self-contained code sample in the "code" field (no markdown fences, raw code only). The question typically asks to predict output, identify the bug, or pick the correct behaviour/typing.
- For "conceptual" questions: "code" must be null.
- "explanation" must teach: state why the correct answer is right AND briefly why each distractor is wrong. 3-6 sentences.
- Never reveal the answer inside the question or options.
- Options must be plain text (short code fragments inside options are fine).

Respond ONLY with JSON, no prose:
{
  "questions": [
    {
      "format": "conceptual" | "code_snippet",
      "subtopic": "<subtopic>",
      "question": "<question text>",
      "code": "<raw code>" | null,
      "options": ["...", "...", "...", "..."],
      "correctIndex": 0,
      "explanation": "<why correct + why others are wrong>"
    }
  ]
}`;

export class GeneratorAgent extends BaseAgent {
  constructor() {
    super("GeneratorAgent", SYSTEM, { maxTokens: 8000, temperature: 0.8 });
  }

  /**
   * Generates questions in batches so token limits are never an issue.
   */
  async generate({ topic, difficulty, items }, onBatch) {
    const BATCH = 5;
    const all = [];
    for (let i = 0; i < items.length; i += BATCH) {
      const batch = items.slice(i, i + BATCH);
      const specLines = batch
        .map(
          (s, idx) =>
            `${idx + 1}. subtopic: "${s.subtopic}", format: ${s.format}, angle: ${s.angle || "n/a"}`
        )
        .join("\n");

      const result = await this.callJSON(
        `Write ${batch.length} multiple-choice questions.
Topic: ${topic}
Difficulty: ${difficulty} (calibrate accordingly; "very hard" means staff-level depth)

Question specs:
${specLines}

Return exactly ${batch.length} questions in the same order as the specs.`
      );

      const qs = (result.questions || []).slice(0, batch.length);
      all.push(...qs);
      if (onBatch) onBatch(all.length, items.length);
    }
    return all;
  }
}
