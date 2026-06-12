import { useEffect, useState } from "react";

const STAGES = [
  { agent: "PlannerAgent", doing: "Designing the blueprint — distinct subtopics, formats, angles" },
  { agent: "GeneratorAgent", doing: "Drafting interview-grade questions in batches" },
  { agent: "ReviewerAgent", doing: "Executing snippets mentally, verifying answers, fixing drafts" },
];

export function GeneratingView({ label }: { label: string }) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    // The backend doesn't stream progress; advance the indicator on a
    // schedule roughly matching real pipeline timing.
    const timers = [
      setTimeout(() => setStage(1), 9000),
      setTimeout(() => setStage(2), 28000),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div className="generating">
      <p className="generating-label">{label}</p>
      <div className="pipeline">
        {STAGES.map((s, i) => (
          <div
            key={s.agent}
            className={`pipeline-stage ${i < stage ? "done" : i === stage ? "active" : ""}`}
          >
            <span className="pipeline-dot" aria-hidden="true" />
            <div>
              <span className="pipeline-agent">{s.agent}</span>
              <span className="pipeline-doing">{s.doing}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="generating-hint">
        Three agents run in sequence. Larger quizzes take longer — up to a minute or two for 25
        questions.
      </p>
    </div>
  );
}
