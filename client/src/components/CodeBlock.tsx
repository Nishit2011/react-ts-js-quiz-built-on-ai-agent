export function CodeBlock({ code }: { code: string }) {
  const lines = code.replace(/\n+$/, "").split("\n");
  return (
    <div className="codeblock" aria-label="code sample">
      <div className="codeblock-gutter" aria-hidden="true">
        {lines.map((_, i) => (
          <span key={i}>{i + 1}</span>
        ))}
      </div>
      <pre>
        <code>{lines.join("\n")}</code>
      </pre>
    </div>
  );
}
