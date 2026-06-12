import { useState } from "react";
import type { Topic, Difficulty, QuizType } from "../types";

const TOPICS: { value: Topic; blurb: string }[] = [
  { value: "React", blurb: "Hooks, rendering, reconciliation, performance" },
  { value: "JavaScript", blurb: "Event loop, closures, prototypes, async" },
  { value: "TypeScript", blurb: "Generics, narrowing, variance, utility types" },
];

const DIFFICULTIES: { value: Difficulty; blurb: string }[] = [
  { value: "medium", blurb: "Mid-level interviews" },
  { value: "hard", blurb: "Senior interviews" },
  { value: "very hard", blurb: "Staff-level depth" },
];

const TYPES: { value: QuizType; label: string; blurb: string }[] = [
  { value: "conceptual", label: "Conceptual", blurb: "Theory & behaviour" },
  { value: "code", label: "Code snippet", blurb: "Predict output, find the bug" },
  { value: "mixed", label: "Mixed", blurb: "Half and half" },
];

export interface SetupParams {
  topic: Topic;
  difficulty: Difficulty;
  quizType: QuizType;
  numQuestions: number;
}

export function SetupView({
  onGenerate,
  apiKeyConfigured,
}: {
  onGenerate: (p: SetupParams) => void;
  apiKeyConfigured: boolean | null;
}) {
  const [topic, setTopic] = useState<Topic>("React");
  const [difficulty, setDifficulty] = useState<Difficulty>("hard");
  const [quizType, setQuizType] = useState<QuizType>("mixed");
  const [numQuestions, setNumQuestions] = useState(10);

  return (
    <div className="setup">
      <section className="panel">
        <h2 className="panel-title">Topic</h2>
        <div className="choice-grid">
          {TOPICS.map((t) => (
            <button
              key={t.value}
              className={`choice ${topic === t.value ? "selected" : ""}`}
              onClick={() => setTopic(t.value)}
            >
              <span className="choice-label">{t.value}</span>
              <span className="choice-blurb">{t.blurb}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2 className="panel-title">Difficulty</h2>
        <div className="choice-grid">
          {DIFFICULTIES.map((d) => (
            <button
              key={d.value}
              className={`choice ${difficulty === d.value ? "selected" : ""}`}
              onClick={() => setDifficulty(d.value)}
            >
              <span className="choice-label">{d.value}</span>
              <span className="choice-blurb">{d.blurb}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2 className="panel-title">Quiz type</h2>
        <div className="choice-grid">
          {TYPES.map((t) => (
            <button
              key={t.value}
              className={`choice ${quizType === t.value ? "selected" : ""}`}
              onClick={() => setQuizType(t.value)}
            >
              <span className="choice-label">{t.label}</span>
              <span className="choice-blurb">{t.blurb}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2 className="panel-title">
          Questions <span className="count-badge">{numQuestions}</span>
        </h2>
        <input
          type="range"
          min={3}
          max={25}
          value={numQuestions}
          onChange={(e) => setNumQuestions(Number(e.target.value))}
          aria-label="Number of questions"
        />
        <div className="range-ends">
          <span>3</span>
          <span>25</span>
        </div>
      </section>

      {apiKeyConfigured === false && (
        <p className="warn">
          The server is running but no Anthropic API key is configured. Copy{" "}
          <code>server/.env.example</code> to <code>server/.env</code>, add your key, and restart
          the server.
        </p>
      )}

      <button
        className="primary-btn"
        onClick={() => onGenerate({ topic, difficulty, quizType, numQuestions })}
      >
        Generate quiz
      </button>
    </div>
  );
}
