import { AssistantMessageProps, UserMessageProps } from "@copilotkit/react-ui";
import { ExternalLink, FileText } from "lucide-react";
import ReactMarkdown from "react-markdown";
import Images from "@/assets/images/Images";
import { userInitials } from "@/lib/helper";
import { cn } from "@/utils/cn";
import type { WebSearchSource } from "@/modules/websearch-chat/api";
import {
  KB_SOURCES_BEGIN,
  KB_SOURCES_END,
  stripLeakedCopilotPayloadMarkersFromVisibleText,
  WEB_SEARCH_SOURCES_BEGIN,
  WEB_SEARCH_SOURCES_END,
} from "../copilotMessageMarkers";

/**
 * Recursively pull plain text out of any AG-UI / CopilotKit message-content shape:
 * `string`, array of parts, `{ text }`, `{ delta }`, `{ output_text }`, nested `content`,
 * `parts`, `blocks`, or typed text chunks (`{ type: "text", text }`).
 *
 * Exported for unit tests.
 */
export function extractTextFromUnknown(u: unknown, depth = 0): string {
  if (depth > 14) return "";
  if (u == null) return "";
  if (typeof u === "string") return u;
  if (typeof u === "number" || typeof u === "boolean") return String(u);
  if (Array.isArray(u)) {
    return u.map((x) => extractTextFromUnknown(x, depth + 1)).join("");
  }
  if (typeof u === "object") {
    const o = u as Record<string, unknown>;
    if (typeof o.text === "string") return o.text;
    if (typeof o.delta === "string") return o.delta;
    if (typeof o.output_text === "string") return o.output_text;
    if (typeof o.message === "string") return o.message;
    if (typeof o.result === "string") return o.result;
    if (o.content !== undefined) return extractTextFromUnknown(o.content, depth + 1);
    if (Array.isArray(o.parts)) {
      return o.parts.map((x) => extractTextFromUnknown(x, depth + 1)).join("");
    }
    if (Array.isArray(o.blocks)) {
      return o.blocks.map((x) => extractTextFromUnknown(x, depth + 1)).join("");
    }
    const typ = o.type;
    if (
      (typ === "text" || typ === "TEXT" || typ === "input_text") &&
      typeof o.text === "string"
    ) {
      return o.text;
    }
  }
  return "";
}

export function assistantPlainText(
  message: AssistantMessageProps["message"],
  rawData?: unknown,
): string {
  if (!message) {
    return rawData != null ? extractTextFromUnknown(rawData).trim() : "";
  }
  const m = message as Record<string, unknown>;
  let out = extractTextFromUnknown(m.content).trim();
  if (out) return out;
  out = extractTextFromUnknown(m.parts).trim();
  if (out) return out;
  if (typeof m.text === "string" && m.text.trim()) return m.text.trim();
  if (rawData != null) {
    out = extractTextFromUnknown(rawData).trim();
    if (out) return out;
  }
  return "";
}

function sourceFaviconUrl(url: string): string | null {
  try {
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(
      new URL(url).hostname,
    )}&sz=32`;
  } catch {
    return null;
  }
}

const assistantMarkdownClass = cn(
  "copilot-assistant-markdown text-[15px] leading-relaxed text-ash-800 break-words",
  "[&_p]:mb-3 [&_p:last-child]:mb-0",
  "[&_h1]:mb-2 [&_h1]:mt-5 [&_h1]:text-xl [&_h1]:font-semibold [&_h1]:text-ash-900 [&_h1]:first:mt-0",
  "[&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-ash-900 [&_h2]:first:mt-0",
  "[&_h3]:mb-1.5 [&_h3]:mt-3 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-ash-900",
  "[&_ul]:my-2 [&_ul]:ml-4 [&_ul]:list-disc [&_ul]:space-y-1",
  "[&_ol]:my-2 [&_ol]:ml-4 [&_ol]:list-decimal [&_ol]:space-y-1",
  "[&_li]:pl-0.5",
  "[&_a]:font-medium [&_a]:text-primary [&_a]:underline-offset-2 hover:[&_a]:underline",
  "[&_strong]:font-semibold [&_strong]:text-ash-900",
  "[&_em]:text-ash-700",
  "[&_hr]:my-5 [&_hr]:border-0 [&_hr]:border-t [&_hr]:border-ash-200",
  "[&_blockquote]:my-3 [&_blockquote]:rounded-r-md [&_blockquote]:border-l-4 [&_blockquote]:border-primary/35 [&_blockquote]:bg-gradient-to-r [&_blockquote]:from-ash-50 [&_blockquote]:to-transparent [&_blockquote]:py-2.5 [&_blockquote]:pl-4 [&_blockquote]:pr-3 [&_blockquote]:text-sm [&_blockquote]:text-ash-700",
  "[&_code]:rounded [&_code]:bg-ash-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[13px] [&_code]:text-ash-800",
  "[&_pre]:my-3 [&_pre]:max-h-64 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-ash-200 [&_pre]:bg-ash-900 [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-[12px] [&_pre]:leading-snug [&_pre]:text-ash-100",
);

export type CopilotDocumentReference = {
  documentName: string;
  url: string | null;
  pageLabel: string | null;
  excerpt?: string;
};

function parsePageLabelFromUnknown(s: Record<string, unknown>): string | null {
  const pageLabel = s.pageLabel;
  if (typeof pageLabel === "string" && pageLabel.trim()) return pageLabel.trim();

  const snakePageLabel = s.page_label;
  if (typeof snakePageLabel === "string" && snakePageLabel.trim()) {
    return snakePageLabel.trim();
  }

  const pageNumbers = Array.isArray(s.page_numbers)
    ? s.page_numbers
    : Array.isArray(s.pageNumbers)
      ? s.pageNumbers
      : null;
  if (pageNumbers) {
    const nums = pageNumbers.filter((n): n is number => typeof n === "number");
    if (nums.length) return nums.join(", ");
  }

  return null;
}

function normalizeDocumentSources(rawSources: unknown): CopilotDocumentReference[] | null {
  if (!Array.isArray(rawSources)) return null;

  const out: CopilotDocumentReference[] = rawSources
    .filter((raw): raw is Record<string, unknown> =>
      Boolean(raw && typeof raw === "object"),
    )
    .map((s) => {
      const documentName =
        (typeof s.documentName === "string" && s.documentName.trim()) ||
        (typeof s.document_name === "string" && s.document_name.trim()) ||
        (typeof s.name === "string" && s.name.trim()) ||
        "Document";

      const urlCandidate =
        (typeof s.url === "string" && s.url.trim()) ||
        (typeof s.document_url === "string" && s.document_url.trim()) ||
        (typeof s.file_url === "string" && s.file_url.trim()) ||
        (typeof s.link === "string" && s.link.trim()) ||
        (typeof s.href === "string" && s.href.trim()) ||
        (typeof s.source_url === "string" && s.source_url.trim()) ||
        null;

      const excerpt =
        (typeof s.excerpt === "string" && s.excerpt.trim()) ||
        (typeof s.relevant_excerpt === "string" && s.relevant_excerpt.trim()) ||
        (typeof s.snippet === "string" && s.snippet.trim()) ||
        undefined;

      return {
        documentName,
        url:
          typeof urlCandidate === "string" && /^https?:\/\//i.test(urlCandidate)
            ? urlCandidate
            : null,
        pageLabel: parsePageLabelFromUnknown(s),
        excerpt,
      };
    });

  return out.length ? out : null;
}

/**
 * Splits knowledge-base tool text: visible answer vs JSON for document reference cards.
 * Markers match `formatKnowledgeBaseCopilotToolMarkdown` (Copilot tool return), not the REST body.
 */
export function parseKnowledgeBaseSourcesPayload(content: string): {
  displayBody: string;
  docSources: CopilotDocumentReference[] | null;
} {
  const start = content.indexOf(KB_SOURCES_BEGIN);
  if (start === -1) return { displayBody: content, docSources: null };
  const end = content.indexOf(KB_SOURCES_END, start);
  if (end === -1) {
    return { displayBody: content.slice(0, start).trim(), docSources: null };
  }
  const jsonPart = content
    .slice(start + KB_SOURCES_BEGIN.length, end)
    .trim();
  const before = content.slice(0, start).trim();
  const after = content.slice(end + KB_SOURCES_END.length).trim();
  const displayBody = [before, after].filter(Boolean).join("\n\n").trim();
  try {
    const o = JSON.parse(jsonPart) as { sources?: unknown };
    const docSources = normalizeDocumentSources(o.sources);
    return {
      displayBody,
      docSources,
    };
  } catch {
    return { displayBody: content, docSources: null };
  }
}

export function parseWebSearchAssistantBody(content: string): {
  displayBody: string;
  webSources: WebSearchSource[] | null;
} {
  const start = content.indexOf(WEB_SEARCH_SOURCES_BEGIN);
  if (start === -1) return { displayBody: content, webSources: null };
  const end = content.indexOf(WEB_SEARCH_SOURCES_END, start);
  if (end === -1) {
    return { displayBody: content.slice(0, start).trim(), webSources: null };
  }
  const jsonPart = content
    .slice(start + WEB_SEARCH_SOURCES_BEGIN.length, end)
    .trim();
  const before = content.slice(0, start).trim();
  const after = content.slice(end + WEB_SEARCH_SOURCES_END.length).trim();
  const displayBody = [before, after].filter(Boolean).join("\n\n").trim();
  try {
    const o = JSON.parse(jsonPart) as { sources?: WebSearchSource[] };
    const sources = Array.isArray(o.sources) ? o.sources : [];
    return { displayBody, webSources: sources };
  } catch {
    return { displayBody: content, webSources: null };
  }
}

/** Apply KB markers first, then web-search markers (tool text may include both in sequence). */
export function parseAssistantPayloadLayers(content: string): {
  displayBody: string;
  webSources: WebSearchSource[] | null;
  docSources: CopilotDocumentReference[] | null;
} {
  const kb = parseKnowledgeBaseSourcesPayload(content);
  const web = parseWebSearchAssistantBody(kb.displayBody);
  return {
    displayBody: web.displayBody,
    webSources: web.webSources,
    docSources: kb.docSources,
  };
}

interface EnhancedAssistantMessageProps extends AssistantMessageProps {
  isChatLoading: boolean;
}

export const EnhancedUserMessage: React.FC<UserMessageProps> = ({ message }) => {
  const content = typeof message.content === "string" ? message.content : "";

  return (
    <div className="flex justify-end items-start space-x-2 md:space-x-3 mb-4">
      <div className="max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg">
        <div className="bg-primary/10 rounded-2xl rounded-tr-none px-3 py-2 text-dark border border-primary/20 font-poppins text-sm md:text-base">
          {content}
        </div>
      </div>
      <div className="rounded-xl p-1.5 md:p-2 flex text-primary items-center justify-center bg-secondary border-2 border-primary text-xs md:text-sm font-semibold shadow-avatar-shadow">
        {userInitials()}
      </div>
    </div>
  );
};

/**
 * Mirrors the official CopilotKit `AssistantMessage` pattern (`react-ui/dist/index.mjs`):
 *
 *   - **Always** render content when it exists (during streaming, after run, etc.).
 *   - Render loading dots **alongside** content when this row is the active one and is loading
 *     with no content yet — never as a replacement that hides streamed text.
 *
 * `RenderMessage` from `@copilotkit/react-ui` derives:
 *   - `isLoading`    = `inProgress && isCurrentMessage && !message.content`
 *   - `isGenerating` = `inProgress && isCurrentMessage && !!message.content`
 *
 * We deliberately ignore `isGenerating` for show/hide; it would otherwise hide the streamed
 * markdown while text was already arriving, which was the old bug.
 */
export const EnhancedAssistantMessage: React.FC<EnhancedAssistantMessageProps> = ({
  message,
  rawData,
  isLoading: msgLoading,
  isGenerating,
  isCurrentMessage,
  isChatLoading,
}) => {
  const content = assistantPlainText(message, rawData);
  const hasText = content.trim().length > 0;

  /**
   * CopilotKit passes `isLoading` = `inProgress && isCurrentMessage && !message.content`.
   * If `message.content` is a truthy non-string (e.g. `[]` while streaming), `isLoading` is
   * false and `isGenerating` is true even though we still have no extractable text — the
   * default `AssistantMessage` would show a blank row. Treat "no visible text yet" as
   * loading when the run is still active (`isGenerating` or chat-level loading).
   */
  const showDots =
    !hasText &&
    isCurrentMessage === true &&
    (msgLoading === true ||
      isChatLoading === true ||
      isGenerating === true);

  if (!hasText && !showDots) return null;

  const { displayBody, webSources, docSources } = hasText
    ? (() => {
        const parsed = parseAssistantPayloadLayers(content);
        return {
          ...parsed,
          displayBody: stripLeakedCopilotPayloadMarkersFromVisibleText(
            parsed.displayBody,
          ),
        };
      })()
    : {
        displayBody: "",
        webSources: null as WebSearchSource[] | null,
        docSources: null as CopilotDocumentReference[] | null,
      };

  // Merge sources extracted from the message body with supplemental sources
  // injected by PropertyCopilotRenderMessage (from hidden tool messages in the same turn).
  const rawObj =
    rawData != null && typeof rawData === "object"
      ? (rawData as Record<string, unknown>)
      : null;
  const rawDataDocSources = normalizeDocumentSources(rawObj?.sources);
  const finalDocSources: CopilotDocumentReference[] | null =
    docSources ??
    rawDataDocSources ??
    (rawObj?.__supplementalDocSources as CopilotDocumentReference[] | null) ??
    null;
  const finalWebSources: WebSearchSource[] | null =
    webSources ??
    (rawObj?.__supplementalWebSources as WebSearchSource[] | null) ??
    null;

  return (
    <div
      className="flex items-start space-x-2 md:space-x-3 mb-10"
      data-testid="copilot-assistant-message"
    >
      <div className="py-2 bg-white shadow-avatar-shadow rounded-xl flex items-center justify-center shrink-0">
        <img
          style={{ filter: "brightness(.5)" }}
          src={Images.AssistantIcon}
          width={25}
          height={25}
          alt="AI"
        />
      </div>
      <div className="min-w-0 flex-1 text-start">
        {hasText ? (
          <div className="space-y-3">
            <div
              className="rounded-2xl max-w-max rounded-tl-none border border-ash-150 bg-linear-to-b from-white to-ash-50/40 px-4 py-3 shadow-sm font-poppins"
              data-testid="copilot-assistant-text"
            >
              <div className={assistantMarkdownClass}>
                <ReactMarkdown>{displayBody}</ReactMarkdown>
              </div>
            </div>
            {finalDocSources && finalDocSources.length > 0 ? (
              <div
                className="space-y-1.5 pl-0.5"
                data-testid="copilot-assistant-doc-sources"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ash-500">
                  Sources from your documents ({finalDocSources.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {finalDocSources.map((d, idx) => {
                    const inner = (
                      <>
                        <FileText
                          className="h-4 w-4 shrink-0"
                          aria-hidden
                        />
                        <span className="min-w-0 flex-1 truncate">
                          {d.documentName}
                          {d.pageLabel ? ` · p.${d.pageLabel}` : ""}
                        </span>
                        {d.url ? (
                          <ExternalLink
                            className="h-3.5 w-3.5 shrink-0 text-ash-400 group-hover:text-primary"
                            aria-hidden
                          />
                        ) : null}
                      </>
                    );
                    return d.url ? (
                      <a
                        key={`${d.documentName}-${d.pageLabel ?? "p"}-${idx}`}
                        href={d.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title={d.excerpt || d.documentName}
                        className="pointer-events-auto group inline-flex max-w-[min(100%,18rem)] items-center gap-2 rounded-full border border-ash-200 bg-ash-50 py-1.5 pl-2 pr-2.5 text-xs font-medium text-primary shadow-sm transition-colors hover:border-primary/40 hover:bg-white"
                      >
                        {inner}
                      </a>
                    ) : (
                      <span
                        key={`${d.documentName}-${d.pageLabel ?? "p"}-${idx}`}
                        title={d.excerpt || d.documentName}
                        className="inline-flex max-w-[min(100%,18rem)] items-center gap-2 rounded-full border border-ash-200 bg-ash-50 py-1.5 pl-2 pr-2.5 text-xs font-medium text-ash-700 shadow-sm"
                      >
                        {inner}
                      </span>
                    );
                  })}
                </div>
              </div>
            ) : null}
            {finalWebSources && finalWebSources.length > 0 ? (
              <div
                className="space-y-1.5 pl-0.5"
                data-testid="copilot-assistant-sources"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ash-500">
                  Web sources ({finalWebSources.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {finalWebSources.map((s) => {
                    const fav = sourceFaviconUrl(s.url);
                    const tip = [s.title, s.snippet]
                      .filter(Boolean)
                      .join(" — ");
                    return (
                      <a
                        key={`${s.url}-${s.title}`}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title={tip || s.url}
                        className="pointer-events-auto group inline-flex max-w-[min(100%,18rem)] items-center gap-2 rounded-full border border-ash-200 bg-ash-50 py-1.5 pl-2 pr-2.5 text-xs font-medium text-primary shadow-sm transition-colors hover:border-primary/40 hover:bg-white"
                      >
                        {fav ? (
                          <img
                            src={fav}
                            alt=""
                            className="h-4 w-4 shrink-0 rounded-sm bg-white object-contain"
                            onError={(e) => {
                              e.currentTarget.style.visibility = "hidden";
                            }}
                          />
                        ) : null}
                        <span className="min-w-0 flex-1 truncate">
                          {s.title || "Source"}
                        </span>
                        <ExternalLink
                          className="h-3.5 w-3.5 shrink-0 text-ash-400 group-hover:text-primary"
                          aria-hidden
                        />
                      </a>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div
            className="flex items-center gap-1.5 pt-2 pb-1"
            role="status"
            aria-live="polite"
            data-testid="copilot-assistant-loading"
          >
            <span className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" />
            <span className="w-2 h-2 bg-primary/60 rounded-full animate-bounce [animation-delay:0.15s]" />
            <span className="w-2 h-2 bg-primary/60 rounded-full animate-bounce [animation-delay:0.3s]" />
          </div>
        )}
      </div>
    </div>
  );
};
