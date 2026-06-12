import { useEffect, useState } from "react";
import { api } from "./api";
import type { QuizSet, QuizSetSummary, Attempt, Insights } from "./types";
import { SetupView, type SetupParams } from "./components/SetupView";
import { GeneratingView } from "./components/GeneratingView";
import { QuizView } from "./components/QuizView";
import { ResultsView } from "./components/ResultsView";
import { LibraryView } from "./components/LibraryView";

type View =
  | { name: "setup" }
  | { name: "generating"; label: string }
  | { name: "taking"; set: QuizSet }
  | {
      name: "results";
      set: QuizSet;
      answers: (number | null)[];
      score: number;
      attemptId: string;
      insights?: Insights | null;
    }
  | { name: "review"; set: QuizSet; latestAttempt: Attempt | null }
  | { name: "library" };

export default function App() {
  const [view, setView] = useState<View>({ name: "setup" });
  const [sets, setSets] = useState<QuizSetSummary[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiKeyConfigured, setApiKeyConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    api
      .health()
      .then((h) => setApiKeyConfigured(h.apiKeyConfigured))
      .catch(() =>
        setError("Cannot reach the server. Is it running on port 8787? (npm run dev:server)")
      );
  }, []);

  async function refreshLibrary() {
    setLibraryLoading(true);
    try {
      setSets(await api.listSets());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLibraryLoading(false);
    }
  }

  async function handleGenerate(params: SetupParams) {
    setError(null);
    setView({
      name: "generating",
      label: `Building a ${params.difficulty} ${params.quizType} quiz · ${params.topic} · ${params.numQuestions} questions`,
    });
    try {
      const set = await api.generateQuiz(params);
      setView({ name: "taking", set });
    } catch (e) {
      setError((e as Error).message);
      setView({ name: "setup" });
    }
  }

  async function handleSubmit(set: QuizSet, answers: (number | null)[]) {
    setError(null);
    try {
      const result = await api.submitAttempt(set.id, answers);
      setView({
        name: "results",
        set,
        answers,
        score: result.score,
        attemptId: result.attemptId,
        insights: null,
      });
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function openSet(id: string, mode: "taking" | "review") {
    setError(null);
    try {
      const set = await api.getSet(id);
      if (mode === "taking") {
        setView({ name: "taking", set });
      } else {
        const attempts = await api.listAttempts(id);
        setView({ name: "review", set, latestAttempt: attempts[0] ?? null });
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.deleteSet(id);
      await refreshLibrary();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function goLibrary() {
    setView({ name: "library" });
    void refreshLibrary();
  }

  return (
    <div className="app">
      <header className="masthead">
        <button
          className="brand"
          onClick={() => setView({ name: "setup" })}
          aria-label="Go to quiz setup"
        >
          <span className="brand-mark">{"{?}"}</span>
          <span className="brand-name">Quiz Agent Studio</span>
        </button>
        <nav className="masthead-nav">
          <button
            className={`nav-link ${view.name === "setup" || view.name === "generating" ? "on" : ""}`}
            onClick={() => setView({ name: "setup" })}
          >
            New quiz
          </button>
          <button
            className={`nav-link ${view.name === "library" ? "on" : ""}`}
            onClick={goLibrary}
          >
            Library
          </button>
        </nav>
      </header>

      {error && (
        <div className="error-bar" role="alert">
          {error}
          <button className="error-dismiss" onClick={() => setError(null)} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      <main className="main">
        {view.name === "setup" && (
          <SetupView onGenerate={handleGenerate} apiKeyConfigured={apiKeyConfigured} />
        )}

        {view.name === "generating" && <GeneratingView label={view.label} />}

        {view.name === "taking" && (
          <QuizView
            set={view.set}
            onSubmit={(answers) => void handleSubmit(view.set, answers)}
            onQuit={goLibrary}
          />
        )}

        {view.name === "results" && (
          <ResultsView
            set={view.set}
            answers={view.answers}
            score={view.score}
            attemptId={view.attemptId}
            initialInsights={view.insights ?? null}
            onRetake={() => setView({ name: "taking", set: view.set })}
            onBackToLibrary={goLibrary}
            onNewQuiz={() => setView({ name: "setup" })}
          />
        )}

        {view.name === "review" && (
          <ResultsView
            set={view.set}
            answers={view.latestAttempt?.answers ?? null}
            score={view.latestAttempt?.score ?? null}
            attemptId={view.latestAttempt?.id ?? null}
            initialInsights={view.latestAttempt?.insights ?? null}
            reviewOnly={!view.latestAttempt}
            onRetake={() => setView({ name: "taking", set: view.set })}
            onBackToLibrary={goLibrary}
            onNewQuiz={() => setView({ name: "setup" })}
          />
        )}

        {view.name === "library" && (
          <LibraryView
            sets={sets}
            loading={libraryLoading}
            onRetake={(id) => void openSet(id, "taking")}
            onReview={(id) => void openSet(id, "review")}
            onDelete={(id) => void handleDelete(id)}
            onNewQuiz={() => setView({ name: "setup" })}
          />
        )}
      </main>

      <footer className="footer">
        Planner → Generator → Reviewer → Insight · powered by the Claude API · sets persist in SQLite
      </footer>
    </div>
  );
}
