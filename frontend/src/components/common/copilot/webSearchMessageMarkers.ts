/** Embedded in assistant messages so the UI can render answer + source chips. */
export const WEB_SEARCH_SOURCES_BEGIN = "<<<LANDWISE_WEB_SEARCH_SOURCES>>>";
export const WEB_SEARCH_SOURCES_END = "<<<END_LANDWISE_WEB_SEARCH_SOURCES>>>";

export function stripWebSearchPayloadFromThreadText(content: string): string {
  const start = content.indexOf(WEB_SEARCH_SOURCES_BEGIN);
  if (start === -1) return content;
  const end = content.indexOf(WEB_SEARCH_SOURCES_END, start);
  if (end === -1) return content.slice(0, start).trim();
  const before = content.slice(0, start);
  const after = content.slice(end + WEB_SEARCH_SOURCES_END.length);
  return [before, after].join("").trim();
}
