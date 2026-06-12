import { BaseAgent } from "./baseAgent.js";

const SYSTEM = `You are InsightAgent, a senior frontend interview coach. You receive a completed quiz attempt: the topic, difficulty, and for each question its subtopic, format, the question text, whether the candidate answered correctly, what they picked, and the correct answer.

Your job: produce an honest, actionable diagnosis to help the candidate prepare for senior engineering interviews.

Rules:
- Group misses by underlying concept, not question-by-question. Two wrong closure questions = one weak area "closures", with both as evidence.
- Look at WHICH distractor was picked — the specific misconception matters. Mention it in the evidence.
- Skipped questions count as gaps too.
- Acknowledge genuine strengths briefly (areas with all/mostly correct answers). Do not invent strengths from a single easy question.
- Severity: "high" = repeated misses or a fundamental gap at this difficulty; "medium" = single miss or partial understanding.
- Recommendations must be concrete actions ("re-implement useMemo from scratch and explain when referential equality breaks"), not vague advice ("study hooks more").
- Resources: prefer canonical, stable sources — react.dev docs, MDN, typescriptlang.org handbook, well-known books (e.g. "Effective TypeScript"), justjavascript.com, epicreact.dev, TypeScript playground exercises. Give real URLs only for canonical doc pages you are confident exist (e.g. https://react.dev/reference/react/useMemo, https://developer.mozilla.org/en-US/docs/Web/JavaScript/Event_loop). For books/courses, omit the URL and give the title.
- If the candidate scored perfectly, say so, suggest raising difficulty or switching quiz type, and recommend 1-2 stretch areas adjacent to the subtopics covered.
- Keep the overall summary to 2-3 sentences, plain and direct.

Respond ONLY with JSON, no prose:
{
  "overall": "<2-3 sentence summary of where the candidate stands>",
  "strengths": ["<area>: <one-line note>", ...],
  "weakAreas": [
    {
      "area": "<concept name>",
      "severity": "high" | "medium",
      "evidence": "<which questions were missed and what the wrong picks reveal>",
      "recommendation": "<concrete action to strengthen this>",
      "resources": [
        { "title": "<resource name>", "type": "docs" | "article" | "book" | "course" | "practice", "url": "<url or null>" }
      ]
    }
  ],
  "studyPlan": ["<ordered step 1>", "<step 2>", "<step 3>"]
}`;

export class InsightAgent extends BaseAgent {
  constructor() {
    super("InsightAgent", SYSTEM, { maxTokens: 4096, temperature: 0.4 });
  }

  async analyze({ topic, difficulty, quizType, questions, answers, score }) {
    const items = questions.map((q, i) => {
      const selected = Number.isInteger(answers[i]) ? answers[i] : null;
      return {
        n: i + 1,
        subtopic: q.subtopic,
        format: q.format,
        question: q.question,
        result: selected === null ? "skipped" : selected === q.correctIndex ? "correct" : "wrong",
        picked: selected === null ? null : q.options[selected],
        correctAnswer: q.options[q.correctIndex],
      };
    });

    const insights = await this.callJSON(
      `Analyze this attempt.
Topic: ${topic}
Difficulty: ${difficulty}
Quiz type: ${quizType}
Score: ${score}/${questions.length}

Per-question results:
${JSON.stringify(items, null, 2)}`
    );

    return normalizeInsights(insights);
  }
}

function normalizeInsights(raw) {
  return {
    overall: String(raw?.overall || "Analysis unavailable."),
    strengths: Array.isArray(raw?.strengths) ? raw.strengths.map(String) : [],
    weakAreas: (Array.isArray(raw?.weakAreas) ? raw.weakAreas : []).map((w) => ({
      area: String(w?.area || "General"),
      severity: w?.severity === "high" ? "high" : "medium",
      evidence: String(w?.evidence || ""),
      recommendation: String(w?.recommendation || ""),
      resources: (Array.isArray(w?.resources) ? w.resources : []).map((r) => ({
        title: String(r?.title || "Resource"),
        type: ["docs", "article", "book", "course", "practice"].includes(r?.type) ? r.type : "article",
        url: typeof r?.url === "string" && r.url.startsWith("http") ? r.url : null,
      })),
    })),
    studyPlan: Array.isArray(raw?.studyPlan) ? raw.studyPlan.map(String) : [],
  };
}
