/**
 * BaseAgent — thin wrapper around the Anthropic Messages API.
 * Every specialised agent (Planner, Generator, Reviewer) extends this.
 * Docs: https://docs.claude.com/en/api/overview
 */
const API_URL = "https://api.anthropic.com/v1/messages";

export class BaseAgent {
  constructor(name, systemPrompt, { maxTokens = 4096, temperature = 0.7 } = {}) {
    this.name = name;
    this.systemPrompt = systemPrompt;
    this.maxTokens = maxTokens;
    this.temperature = temperature;
  }

  async call(userPrompt) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey || apiKey.includes("your-key-here")) {
      throw new Error(
        "ANTHROPIC_API_KEY is not set. Copy server/.env.example to server/.env and add your key."
      );
    }

    const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";

    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: this.maxTokens,
        temperature: this.temperature,
        system: this.systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`[${this.name}] Anthropic API ${res.status}: ${errBody}`);
    }

    const data = await res.json();
    const text = (data.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n");

    return text;
  }

  /** Call the model and parse a JSON object/array out of the reply. */
  async callJSON(userPrompt) {
    const raw = await this.call(userPrompt);
    return extractJSON(raw, this.name);
  }
}

/** Tolerant JSON extraction: strips markdown fences and trailing prose. */
export function extractJSON(text, agentName = "agent") {
  let t = text.trim();
  // Strip ```json ... ``` fences if present
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) t = fence[1].trim();

  // Locate the first JSON bracket and its matching end
  const firstObj = t.indexOf("{");
  const firstArr = t.indexOf("[");
  let start = -1;
  let open, close;
  if (firstArr !== -1 && (firstArr < firstObj || firstObj === -1)) {
    start = firstArr; open = "["; close = "]";
  } else if (firstObj !== -1) {
    start = firstObj; open = "{"; close = "}";
  }
  if (start === -1) throw new Error(`[${agentName}] No JSON found in model reply.`);

  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < t.length; i++) {
    const c = t[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === open) depth++;
    else if (c === close) {
      depth--;
      if (depth === 0) {
        const candidate = t.slice(start, i + 1);
        return JSON.parse(candidate);
      }
    }
  }
  throw new Error(`[${agentName}] Unbalanced JSON in model reply.`);
}
