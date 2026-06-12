import { useState } from "react";
import type { QuizSet } from "../types";
import { CodeBlock } from "./CodeBlock";

export function QuizView({
  set,
  onSubmit,
  onQuit,
}: {
  set: QuizSet;
  onSubmit: (answers: (number | null)[]) => void;
  onQuit: () => void;
}) {
  const [answers, setAnswers] = useState<(number | null)[]>(
    Array(set.questions.length).fill(null)
  );
  const [current, setCurrent] = useState(0);

  const q = set.questions[current];
  const answeredCount = answers.filter((a) => a !== null).length;
  const isLast = current === set.questions.length - 1;

  function select(idx: number) {
    setAnswers((prev) => {
      const next = [...prev];
      next[current] = idx;
      return next;
    });
  }

  return (
    <div className="quiz">
      <div className="quiz-meta">
        <span className="tag">{set.topic}</span>
        <span className="tag">{set.difficulty}</span>
        <span className="tag">{set.quizType}</span>
        <span className="quiz-progress">
          {answeredCount}/{set.questions.length} answered
        </span>
      </div>

      <div className="question-strip" role="tablist" aria-label="Questions">
        {set.questions.map((_, i) => (
          <button
            key={i}
            role="tab"
            aria-selected={i === current}
            className={`strip-item ${i === current ? "current" : ""} ${
              answers[i] !== null ? "answered" : ""
            }`}
            onClick={() => setCurrent(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <article className="question-card">
        <header className="question-head">
          <span className="question-number">Q{current + 1}</span>
          <span className="question-subtopic">{q.subtopic}</span>
          <span className={`format-chip ${q.format}`}>
            {q.format === "code_snippet" ? "code" : "concept"}
          </span>
        </header>

        <p className="question-text">{q.question}</p>
        {q.code && <CodeBlock code={q.code} />}

        <div className="options">
          {q.options.map((opt, i) => (
            <button
              key={i}
              className={`option ${answers[current] === i ? "picked" : ""}`}
              onClick={() => select(i)}
            >
              <span className="option-key">{String.fromCharCode(65 + i)}</span>
              <span className="option-text">{opt}</span>
            </button>
          ))}
        </div>
      </article>

      <div className="quiz-actions">
        <button className="ghost-btn" onClick={onQuit}>
          Quit without saving
        </button>
        <div className="quiz-nav">
          <button
            className="secondary-btn"
            disabled={current === 0}
            onClick={() => setCurrent((c) => c - 1)}
          >
            Previous
          </button>
          {!isLast ? (
            <button className="secondary-btn" onClick={() => setCurrent((c) => c + 1)}>
              Next
            </button>
          ) : (
            <button
              className="primary-btn"
              onClick={() => {
                if (
                  answeredCount < set.questions.length &&
                  !window.confirm(
                    `${set.questions.length - answeredCount} question(s) are unanswered and will be marked wrong. Submit anyway?`
                  )
                ) {
                  return;
                }
                onSubmit(answers);
              }}
            >
              Submit quiz
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
