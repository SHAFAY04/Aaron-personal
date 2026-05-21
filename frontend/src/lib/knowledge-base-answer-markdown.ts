/**
 * Adapter: knowledge-base `/knowledge-base/ask` JSON → markdown for chat UIs.
 * **Keep in sync** with `backend-core/src/modules/copilot/knowledge-base-answer-markdown.ts`.
 *
 * Unknown keys on source objects are ignored so the KB API can grow safely.
 * The `answer` string is never parsed for structure — markdown links inside it pass through.
 */
const SOURCE_URL_KEYS = [
  "url",
  "document_url",
  "file_url",
  "link",
  "href",
  "source_url",
] as const;

const SOURCE_NAME_KEYS = ["document_name", "documentName", "name"] as const;

const SOURCE_EXCERPT_KEYS = [
  "relevant_excerpt",
  "excerpt",
  "snippet",
] as const;

function pickFirstUrl(s: Record<string, unknown>): string | undefined {
  for (const key of SOURCE_URL_KEYS) {
    const v = s[key];
    if (typeof v === "string" && /^https?:\/\//i.test(v.trim())) {
      return v.trim();
    }
  }
  return undefined;
}

function pickDocumentName(s: Record<string, unknown>): string {
  for (const key of SOURCE_NAME_KEYS) {
    const v = s[key];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return "Document";
}

function pickExcerpt(s: Record<string, unknown>): string {
  for (const key of SOURCE_EXCERPT_KEYS) {
    const v = s[key];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return "";
}

function safeMarkdownLinkLabel(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\[/g, "(").replace(/\]/g, ")");
}

function formatExcerptAsBlockquote(excerpt: string): string {
  return excerpt.split(/\r?\n/).map((line) => `> ${line}`).join("\n");
}

export function formatKnowledgeBaseAskAsMarkdown(data: unknown): string {
  if (!data || typeof data !== "object") {
    return typeof data === "string" ? data : "_No document response._";
  }
  const d = data as Record<string, unknown>;
  const answer =
    typeof d.answer === "string" && d.answer.trim()
      ? d.answer.trim()
      : "_No answer in knowledge-base response._";

  const gaps = Array.isArray(d.knowledge_gaps)
    ? (d.knowledge_gaps as unknown[]).filter((g) => typeof g === "string")
    : [];
  const confidence =
    typeof d.confidence === "string" ? d.confidence : undefined;

  const sourcesRaw = Array.isArray(d.sources) ? d.sources : [];
  const sources = sourcesRaw.filter(
    (raw): raw is Record<string, unknown> =>
      Boolean(raw && typeof raw === "object"),
  );
  const lines = [answer, ""];

  if (confidence || gaps.length) {
    const meta: string[] = [];
    if (confidence) meta.push(`_Confidence: **${confidence}**_`);
    if (gaps.length)
      meta.push("_Notes: " + gaps.slice(0, 3).join(" ") + "_");
    lines.push(meta.filter(Boolean).join(" · "), "");
  }

  if (sources.length === 0) {
    return lines.join("\n");
  }

  lines.push("### Document sources");

  for (const s of sources) {
    const name = pickDocumentName(s);
    const excerpt = pickExcerpt(s);
    const pages = Array.isArray(s.page_numbers)
      ? (s.page_numbers as unknown[])
          .filter((n) => typeof n === "number")
          .join(", ")
      : Array.isArray(s.pageNumbers)
        ? (s.pageNumbers as unknown[])
            .filter((n) => typeof n === "number")
            .join(", ")
        : "";
    const dt =
      typeof s.date_context === "string" ? s.date_context.trim() : "";
    const docType =
      typeof s.document_type === "string" ? s.document_type.trim() : "";
    const sub = [docType, dt].filter(Boolean).join(" · ");
    const url = pickFirstUrl(s);

    const label = safeMarkdownLinkLabel(name);
    const titleMd = url
      ? `[**${label}**](${url})`
      : `**${name.replace(/\*\*/g, "")}**`;

    lines.push(
      `- ${titleMd}${pages ? ` (p. ${pages})` : ""}${sub ? ` — _${sub}_` : ""}`,
    );
    if (excerpt) {
      lines.push(formatExcerptAsBlockquote(excerpt));
    }
  }

  return lines.join("\n");
}

/** @deprecated Use `formatKnowledgeBaseAskAsMarkdown` */
export const markdownFromKnowledgeBaseAsk = formatKnowledgeBaseAskAsMarkdown;
