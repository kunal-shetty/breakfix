"use client";

// Loading code for fix-code mode from a file: plain code files are read in the browser, Word
// documents (.docx) are sent to /api/extract for their text, the same way document mode reads them.

const EXT_TO_LANG: Record<string, string> = {
  py: "python", js: "javascript", jsx: "javascript", mjs: "javascript", cjs: "javascript",
  ts: "typescript", tsx: "typescript", java: "java", c: "c", h: "c", cpp: "cpp", cc: "cpp", hpp: "cpp",
  cs: "csharp", go: "go", rs: "rust", php: "php", rb: "ruby", sql: "sql",
};

const PLAIN = [
  "py", "js", "jsx", "mjs", "cjs", "ts", "tsx", "java", "c", "h", "cpp", "cc", "hpp", "cs", "go", "rs", "php",
  "rb", "sql", "kt", "kts", "swift", "scala", "dart", "lua", "r", "pl", "sh", "bash", "ps1", "html", "css",
  "scss", "vue", "svelte", "json", "yaml", "yml", "toml", "xml", "ipynb", "txt", "md",
];

/** For the file picker's accept attribute. */
export const CODE_FILE_ACCEPT = [...PLAIN, "docx"].map((e) => "." + e).join(",");

export interface LoadedCode {
  code: string;
  /** Detected from the extension, or null to leave the language picker as it is. */
  language: string | null;
}

export async function loadCodeFile(file: File): Promise<LoadedCode> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";

  if (ext === "doc") {
    throw new Error("Old .doc files aren't supported. Save it as .docx in Word and try again.");
  }

  if (ext === "docx") {
    const form = new FormData();
    form.append("file", file);
    form.append("as", "code"); // keep line structure and indentation
    const res = await fetch("/api/extract", { method: "POST", body: form });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not read this Word document.");
    return { code: String(data.text ?? ""), language: null };
  }

  if (!PLAIN.includes(ext) && !file.type.startsWith("text/")) {
    throw new Error("That file type isn't supported. Use a code file, a .txt or a Word (.docx) document.");
  }
  return { code: await file.text(), language: EXT_TO_LANG[ext] ?? null };
}
