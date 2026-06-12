import type { QuizSet, Insights } from "../types";
import { CodeBlock } from "./CodeBlock";
import { InsightsPanel } from "./InsightsPanel";

export function ResultsView({
  set,
  answers,
  score,
  attemptId,
  initialInsights = null,
  onRetake,
  onBackToLibrary,
  onNewQuiz,
  reviewOnly = false,
}: {
  set: QuizSet;
  answers: (number | null)[] | null;
  score: number | null;
  attemptId: string | null;
  initialInsights?: Insights | null;
  onRetake: () => void;
  onBackToLibrary: () => void;
  onNewQuiz: () => void;
  reviewOnly?: boolean;
}) {
  const total = set.questions.length;
  const pct = score !== null ? Math.round((score / total) * 100) : null;

  return (
    <div className="results">
      <header className="results-head">
        {!reviewOnly && score !== null ? (
          <>
            <div className="score-ring" data-grade={pct! >= 80 ? "good" : pct! >= 50 ? "mid" : "low"}>
              <span className="score-big">
                {score}/{total}
              </span>
              <span className="score-pct">{pct}%</span>
            </div>
            <p className="results-verdict">
              {pct! >= 80
                ? "Interview-ready on this set. Push the difficulty up."
                : pct! >= 50
                ? "Solid base — review the misses below before retaking."
                : "Plenty to learn here. Read every explanation, then retake."}
            </p>
          </>
        ) : (
          <p className="results-verdict">
            Solutions and explanations for this set. Retake any time to test yourself again.
          </p>
        )}
        <div className="results-actions">
          <button className="primary-btn" onClick={onRetake}>
            Retake this quiz
          </button>
          <button className="secondary-btn" onClick={onNewQuiz}>
            New quiz
          </button>
          <button className="ghost-btn" onClick={onBackToLibrary}>
            Library
          </button>
        </div>
      </header>

      {set.agentTrace?.length > 0 && (
        <details className="trace">
          <summary>How this quiz was built (agent trace)</summary>
          <ul>
            {set.agentTrace.map((t, i) => (
              <li key={i}>
                <span className="trace-agent">{t.agent}</span> — {t.detail}{" "}
                <span className="trace-ms">({(t.ms / 1000).toFixed(1)}s)</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {attemptId && (
        <InsightsPanel setId={set.id} attemptId={attemptId} initialInsights={initialInsights} />
      )}

      <div className="solutions">
        {set.questions.map((q, i) => {
          const selected = answers ? answers[i] : null;
          const correct = selected !== null && selected === q.correctIndex;
          return (
            <article key={q.id} className="solution-card">
              <header className="question-head">
                <span className="question-number">Q{i + 1}</span>
                <span className="question-subtopic">{q.subtopic}</span>
                {answers &&
                  (correct ? (
                    <span className="verdict-chip right">correct</span>
                  ) : selected === null ? (
                    <span className="verdict-chip skipped">skipped</span>
                  ) : (
                    <span className="verdict-chip wrong">wrong</span>
                  ))}
              </header>

              <p className="question-text">{q.question}</p>
              {q.code && <CodeBlock code={q.code} />}

              <div className="options">
                {q.options.map((opt, oi) => {
                  const classes = ["option", "static"];
                  if (oi === q.correctIndex) classes.push("is-correct");
                  if (selected === oi && oi !== q.correctIndex) classes.push("is-wrong-pick");
                  return (
                    <div key={oi} className={classes.join(" ")}>
                      <span className="option-key">{String.fromCharCode(65 + oi)}</span>
                      <span className="option-text">{opt}</span>
                      {oi === q.correctIndex && <span className="option-mark">✓ answer</span>}
                      {selected === oi && oi !== q.correctIndex && (
                        <span className="option-mark">your pick</span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="explanation">
                <span className="explanation-label">Why</span>
                <p>{q.explanation}</p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
