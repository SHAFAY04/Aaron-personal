import {
  WEB_SEARCH_SOURCES_BEGIN,
  WEB_SEARCH_SOURCES_END,
} from "./webSearchMessageMarkers";

/**
 * Hidden payloads appended to assistant/tool text so the UI can split “answer” vs references.
 * Must stay aligned with `backend-core/src/modules/copilot/knowledge-base-ask-api.ts` markers.
 */
export const KB_SOURCES_BEGIN = "<<<LANDWISE_KB_SOURCES>>>";
export const KB_SOURCES_END = "<<<END_LANDWISE_KB_SOURCES>>>";

export { WEB_SEARCH_SOURCES_BEGIN, WEB_SEARCH_SOURCES_END };

export function stripKnowledgeBasePayloadFromThreadText(content: string): string {
  const start = content.indexOf(KB_SOURCES_BEGIN);
  if (start === -1) return content;
  const end = content.indexOf(KB_SOURCES_END, start);
  if (end === -1) return content.slice(0, start).trim();
  const before = content.slice(0, start);
  const after = content.slice(end + KB_SOURCES_END.length);
  return [before, after].join("").trim();
}

export function stripCopilotPayloadMarkersFromThreadText(content: string): string {
  let s = stripKnowledgeBasePayloadFromThreadText(content);
  const wb = s.indexOf(WEB_SEARCH_SOURCES_BEGIN);
  if (wb !== -1) {
    s = s.slice(0, wb).trim();
  }
  return s;
}

/**
 * Last-resort strip for anything that still leaks into the visible assistant bubble
 * (malformed JSON, streaming without `END` yet, or duplicate partial markers).
 */
export function stripLeakedCopilotPayloadMarkersFromVisibleText(text: string): string {
  let s = text;
  const removeBlock = (begin: string, end: string) => {
    let i = s.indexOf(begin);
    while (i !== -1) {
      const j = s.indexOf(end, i + begin.length);
      if (j === -1) {
        s = s.slice(0, i).trim();
        i = s.indexOf(begin);
        continue;
      }
      s = (s.slice(0, i) + s.slice(j + end.length)).trim();
      i = s.indexOf(begin);
    }
  };
  removeBlock(KB_SOURCES_BEGIN, KB_SOURCES_END);
  removeBlock(WEB_SEARCH_SOURCES_BEGIN, WEB_SEARCH_SOURCES_END);
  return s;
}
