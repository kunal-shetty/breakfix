import type { CodeIssue, FixRequest, FixResult, Severity } from "@/lib/types";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MAX_CODE_CHARS = 20_000;

const SYSTEM_PROMPT = `You are an expert code reviewer and debugger.
The user gives you a code snippet (usually Python) that contains bugs.
Find EVERY problem: syntax errors, runtime errors, logic bugs, wrong API usage,
edge cases, and notable bad practices. Then produce a fully corrected version.

Respond with ONLY a JSON object of this exact shape:
{
  "language": "detected language, e.g. python",
  "summary": "1-3 sentence overview of what was wrong",
  "issues": [
    {
      "line": <line number in the ORIGINAL code, or null if not line-specific>,
      "severity": "error" | "warning" | "suggestion",
      "title": "short name of the issue",
      "problem": "what is wrong",
      "why": "why it is wrong / what would happen at runtime",
      "fix": "how it was fixed"
    }
  ],
  "fixedCode": "the COMPLETE corrected code, not a diff or excerpt"
}

Rules:
- "error" = would crash or give wrong results; "warning" = risky / likely bug; "suggestion" = style or best practice.
- Order issues by line number.
- Keep the original intent and structure of the code; do not rewrite needlessly.
- fixedCode must be plain code with no markdown fences.
- If the code has no problems, return an empty issues array and the original code.`;

const SEVERITIES: Severity[] = ["error", "warning", "suggestion"];

function stripFences(code: string): string {
  return code.replace(/^```[\w+-]*\n?/, "").replace(/\n?```\s*$/, "");
}

function normalize(raw: unknown, fallbackLang: string): FixResult {
  const obj = (raw ?? {}) as Record<string, unknown>;
  const issues: CodeIssue[] = Array.isArray(obj.issues)
    ? obj.issues.map((i: Record<string, unknown>) => ({
        line: typeof i.line === "number" ? i.line : Number(i.line) || null,
        severity: SEVERITIES.includes(i.severity as Severity)
          ? (i.severity as Severity)
          : "error",
        title: String(i.title ?? "Issue"),
        problem: String(i.problem ?? ""),
        why: String(i.why ?? ""),
        fix: String(i.fix ?? ""),
      }))
    : [];

  return {
    language: String(obj.language || fallbackLang || "python"),
    summary: String(obj.summary ?? ""),
    issues,
    fixedCode: stripFences(String(obj.fixedCode ?? "")),
  };
}

function numbered(code: string): string {
  return code
    .split("\n")
    .map((l, i) => `${String(i + 1).padStart(4)} | ${l}`)
    .join("\n");
}

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "GROQ_API_KEY is not set. Add it to .env.local and restart the dev server." },
      { status: 500 },
    );
  }

  let body: FixRequest;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const code = (body.code ?? "").trim();
  if (!code) {
    return Response.json({ error: "Please paste some code to fix." }, { status: 400 });
  }
  if (code.length > MAX_CODE_CHARS) {
    return Response.json(
      { error: `Code is too long (max ${MAX_CODE_CHARS} characters).` },
      { status: 413 },
    );
  }

  const language = body.language && body.language !== "auto" ? body.language : "";
  const userMessage = [
    language ? `Language: ${language}` : "Language: detect it automatically",
    body.context?.trim() ? `Extra context from the user: ${body.context.trim()}` : "",
    "Code (line numbers are shown on the left for reference only, they are NOT part of the code):",
    numbered(code),
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const res = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        temperature: 0.1,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userMessage },
        ],
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("Groq error", res.status, text);
      return Response.json(
        { error: `Groq API error (${res.status}): ${text.slice(0, 300)}` },
        { status: 502 },
      );
    }

    const data = await res.json();
    const content: string = data?.choices?.[0]?.message?.content ?? "";
    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      return Response.json(
        { error: "The model returned an invalid response. Please try again." },
        { status: 502 },
      );
    }

    return Response.json(normalize(parsed, language));
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Could not reach Groq. Check your connection." }, { status: 502 });
  }
}
