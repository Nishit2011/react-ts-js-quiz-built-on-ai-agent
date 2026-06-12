import type { QuizSetSummary } from "../types";

export function LibraryView({
  sets,
  loading,
  onRetake,
  onReview,
  onDelete,
  onNewQuiz,
}: {
  sets: QuizSetSummary[];
  loading: boolean;
  onRetake: (id: string) => void;
  onReview: (id: string) => void;
  onDelete: (id: string) => void;
  onNewQuiz: () => void;
}) {
  if (loading) return <p className="muted">Loading saved sets…</p>;

  if (sets.length === 0) {
    return (
      <div className="empty">
        <p>No saved quiz sets yet. Every quiz you generate is saved here automatically.</p>
        <button className="primary-btn" onClick={onNewQuiz}>
          Generate your first quiz
        </button>
      </div>
    );
  }

  return (
    <div className="library">
      {sets.map((s) => (
        <article key={s.id} className="set-card">
          <div className="set-main">
            <h3 className="set-title">{s.topic}</h3>
            <div className="set-tags">
              <span className="tag">{s.difficulty}</span>
              <span className="tag">{s.quizType}</span>
              <span className="tag">{s.numQuestions} questions</span>
            </div>
            <p className="set-sub">
              {new Date(s.createdAt + "Z").toLocaleString()} ·{" "}
              {s.attemptCount === 0
                ? "not attempted"
                : `${s.attemptCount} attempt${s.attemptCount > 1 ? "s" : ""}, last score ${s.lastScore}/${s.lastTotal}`}
            </p>
          </div>
          <div className="set-actions">
            <button className="secondary-btn" onClick={() => onRetake(s.id)}>
              {s.attemptCount === 0 ? "Take quiz" : "Retake"}
            </button>
            <button className="ghost-btn" onClick={() => onReview(s.id)}>
              Solutions
            </button>
            <button
              className="ghost-btn danger"
              onClick={() => {
                if (window.confirm("Delete this quiz set and its attempts?")) onDelete(s.id);
              }}
            >
              Delete
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
