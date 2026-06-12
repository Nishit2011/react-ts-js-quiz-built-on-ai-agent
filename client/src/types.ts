export type Topic = "React" | "JavaScript" | "TypeScript";
export type Difficulty = "medium" | "hard" | "very hard";
export type QuizType = "conceptual" | "code" | "mixed";

export interface Question {
  id: string;
  number: number;
  format: "conceptual" | "code_snippet";
  subtopic: string;
  question: string;
  code: string | null;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AgentTraceStep {
  agent: string;
  detail: string;
  subtopics?: string[];
  ms: number;
}

export interface QuizSet {
  id: string;
  topic: Topic;
  difficulty: Difficulty;
  quizType: QuizType;
  numQuestions: number;
  questions: Question[];
  agentTrace: AgentTraceStep[];
  createdAt: string;
}

export interface QuizSetSummary {
  id: string;
  topic: Topic;
  difficulty: Difficulty;
  quizType: QuizType;
  numQuestions: number;
  createdAt: string;
  attemptCount: number;
  lastScore: number | null;
  lastTotal: number | null;
}

export interface AttemptResult {
  attemptId: string;
  score: number;
  total: number;
  detail: { questionId: string; selected: number | null; correct: boolean }[];
}

export interface InsightResource {
  title: string;
  type: "docs" | "article" | "book" | "course" | "practice";
  url: string | null;
}

export interface WeakArea {
  area: string;
  severity: "high" | "medium";
  evidence: string;
  recommendation: string;
  resources: InsightResource[];
}

export interface Insights {
  overall: string;
  strengths: string[];
  weakAreas: WeakArea[];
  studyPlan: string[];
}

export interface Attempt {
  id: string;
  setId: string;
  answers: (number | null)[];
  score: number;
  total: number;
  insights: Insights | null;
  completedAt: string;
}
