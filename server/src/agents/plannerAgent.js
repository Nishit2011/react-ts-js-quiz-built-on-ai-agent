import { BaseAgent } from "./baseAgent.js";

const SYSTEM = `You are PlannerAgent, an expert curriculum designer for senior frontend engineering interviews (Big Tech: Amazon, Google, Meta, Microsoft level).

Your job: given a topic, difficulty, quiz type and question count, design a quiz BLUEPRINT — not the questions themselves. Spread coverage across distinct, interview-relevant subtopics so no two questions test the same thing.

Difficulty calibration:
- "medium": mid-level engineer interviews. Solid fundamentals, common patterns, typical gotchas.
- "hard": senior engineer interviews. Edge cases, performance, internals, less-known behaviours.
- "very hard": staff/principal level. Deep internals (event loop microtask ordering, fiber reconciliation, type-system variance, structural typing corner cases), tricky output-prediction, design trade-offs.

Format meanings:
- "conceptual": theory/behaviour question answerable without reading code.
- "code_snippet": question is built around a short code sample (predict output, find the bug, pick the correct typing, etc.).

Respond ONLY with JSON, no prose, in this exact shape:
{
  "summary": "<one-sentence plan summary>",
  "items": [
    { "subtopic": "<specific subtopic>", "format": "conceptual" | "code_snippet", "angle": "<what to test, one phrase>" }
  ]
}`;

export class PlannerAgent extends BaseAgent {
  constructor() {
    super("PlannerAgent", SYSTEM, { maxTokens: 2048, temperature: 0.8 });
  }

  async plan({ topic, difficulty, quizType, numQuestions }) {
    const formatRule =
      quizType === "conceptual"
        ? `All ${numQuestions} items must have format "conceptual".`
        : quizType === "code"
        ? `All ${numQuestions} items must have format "code_snippet".`
        : `Mix formats roughly 50/50 between "conceptual" and "code_snippet" across the ${numQuestions} items.`;

    const blueprint = await this.callJSON(
      `Design a blueprint for a quiz.
Topic: ${topic}
Difficulty: ${difficulty}
Quiz type: ${quizType}
Number of questions: ${numQuestions}

${formatRule}
Return exactly ${numQuestions} items. Subtopics must be distinct.`
    );

    // Defensive normalisation
    const items = (blueprint.items || []).slice(0, numQuestions);
    while (items.length < numQuestions) {
      items.push({ subtopic: `${topic} fundamentals`, format: quizType === "code" ? "code_snippet" : "conceptual", angle: "core behaviour" });
    }
    if (quizType === "conceptual") items.forEach((i) => (i.format = "conceptual"));
    if (quizType === "code") items.forEach((i) => (i.format = "code_snippet"));

    return { summary: blueprint.summary || "Quiz blueprint created.", items };
  }
}
