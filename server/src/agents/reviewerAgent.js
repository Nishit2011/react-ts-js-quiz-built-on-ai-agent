import { BaseAgent } from "./baseAgent.js";

const SYSTEM = `You are ReviewerAgent, a meticulous technical reviewer for interview quiz questions. You receive draft multiple-choice questions and must verify each one:

1. The option at "correctIndex" is genuinely and unambiguously correct. Mentally execute any code sample before judging.
2. No other option is also correct (or arguably correct).
3. The question is clear, self-contained, and at the stated difficulty.
4. The explanation is accurate and addresses the distractors.

If a question fails any check, FIX it (rewrite the question, options, correctIndex and/or explanation). Keep the same subtopic and format. If it passes, return it unchanged.

Respond ONLY with JSON, no prose:
{
  "fixedCount": <number of questions you had to modify>,
  "questions": [ <same schema as input, full corrected list, same order, same length> ]
}`;

export class ReviewerAgent extends BaseAgent {
  constructor() {
    super("ReviewerAgent", SYSTEM, { maxTokens: 8000, temperature: 0.2 });
  }

  async review({ topic, difficulty, questions }) {
    const BATCH = 5;
    let fixedCount = 0;
    const reviewed = [];

    for (let i = 0; i < questions.length; i += BATCH) {
      const batch = questions.slice(i, i + BATCH);
      const result = await this.callJSON(
        `Review these ${batch.length} draft questions for a ${difficulty} ${topic} interview quiz. Verify and fix where needed.

${JSON.stringify({ questions: batch }, null, 2)}`
      );
      const out = (result.questions || []).slice(0, batch.length);
      // If the reviewer dropped anything, fall back to the draft
      while (out.length < batch.length) out.push(batch[out.length]);
      reviewed.push(...out);
      fixedCount += Number(result.fixedCount) || 0;
    }

    return { fixedCount, questions: reviewed };
  }
}
