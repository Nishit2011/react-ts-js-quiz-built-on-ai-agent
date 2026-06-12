import { useState } from "react";
import type { Insights } from "../types";
import { api } from "../api";

export function InsightsPanel({
  setId,
  attemptId,
  initialInsights,
}: {
  setId: string;
  attemptId: string;
  initialInsights: Insights | null;
}) {
  const [insights, setInsights] = useState<Insights | null>(initialInsights);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      setInsights(await api.generateInsights(setId, attemptId));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  if (!insights) {
    return (
      <section className="insights">
        <header className="insights-head">
          <h2 className="insights-title">Insights</h2>
          <span className="insights-byline">InsightAgent</span>
        </header>
        <p className="muted">
          Get a coach's read on this attempt: which areas are weak, exactly what to do about each,
          and what to study.
        </p>
        {error && <p className="warn">{error}</p>}
        <button className="secondary-btn" onClick={generate} disabled={loading}>
          {loading ? "Analyzing your answers…" : "Generate insights"}
        </button>
      </section>
    );
  }

  return (
    <section className="insights">
      <header className="insights-head">
        <h2 className="insights-title">Insights</h2>
        <span className="insights-byline">InsightAgent</span>
      </header>

      <p className="insights-overall">{insights.overall}</p>

      {insights.strengths.length > 0 && (
        <div className="insights-block">
          <h3 className="insights-label">Holding up well</h3>
          <ul className="strength-list">
            {insights.strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}

      {insights.weakAreas.length > 0 && (
        <div className="insights-block">
          <h3 className="insights-label">Weak areas</h3>
          <div className="weak-list">
            {insights.weakAreas.map((w, i) => (
              <article key={i} className={`weak-card ${w.severity}`}>
                <header className="weak-head">
                  <span className="weak-area">{w.area}</span>
                  <span className={`severity-chip ${w.severity}`}>{w.severity}</span>
                </header>
                <p className="weak-evidence">{w.evidence}</p>
                <p className="weak-reco">
                  <span className="weak-reco-label">Do this:</span> {w.recommendation}
                </p>
                {w.resources.length > 0 && (
                  <ul className="resource-list">
                    {w.resources.map((r, ri) => (
                      <li key={ri}>
                        <span className="resource-type">{r.type}</span>
                        {r.url ? (
                          <a href={r.url} target="_blank" rel="noreferrer">
                            {r.title}
                          </a>
                        ) : (
                          <span>{r.title}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {insights.studyPlan.length > 0 && (
        <div className="insights-block">
          <h3 className="insights-label">Study plan</h3>
          <ol className="study-plan">
            {insights.studyPlan.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </div>
      )}

      <p className="insights-note">
        Resource links are model-suggested — verify before relying on them.
      </p>
    </section>
  );
}
