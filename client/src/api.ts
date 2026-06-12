import type {
  QuizSet,
  QuizSetSummary,
  AttemptResult,
  Attempt,
  Insights,
  Topic,
  Difficulty,
  QuizType,
} from "./types";

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) msg = body.error;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () =>
    fetch("/api/health").then(handle<{ ok: boolean; apiKeyConfigured: boolean }>),

  generateQuiz: (params: {
    topic: Topic;
    difficulty: Difficulty;
    quizType: QuizType;
    numQuestions: number;
  }) =>
    fetch("/api/quizzes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    }).then(handle<QuizSet>),

  listSets: () => fetch("/api/quizzes").then(handle<QuizSetSummary[]>),

  getSet: (id: string) => fetch(`/api/quizzes/${id}`).then(handle<QuizSet>),

  deleteSet: (id: string) =>
    fetch(`/api/quizzes/${id}`, { method: "DELETE" }).then(handle<{ deleted: boolean }>),

  submitAttempt: (id: string, answers: (number | null)[]) =>
    fetch(`/api/quizzes/${id}/attempts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers }),
    }).then(handle<AttemptResult>),

  listAttempts: (id: string) =>
    fetch(`/api/quizzes/${id}/attempts`).then(handle<Attempt[]>),

  generateInsights: (setId: string, attemptId: string) =>
    fetch(`/api/quizzes/${setId}/attempts/${attemptId}/insights`, {
      method: "POST",
    }).then(handle<Insights>),
};
