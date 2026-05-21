import type { WebSearchChatResponse } from '@/modules/websearch-chat/api';
import {
  WEB_SEARCH_SOURCES_BEGIN,
  WEB_SEARCH_SOURCES_END,
} from './webSearchMessageMarkers';

export {
  formatKnowledgeBaseAskAsMarkdown,
  formatKnowledgeBaseAskAsMarkdown as markdownFromKnowledgeBaseAsk,
} from '@/lib/knowledge-base-answer-markdown';

/** Assistant bubble: markdown body + hidden JSON block for chip UI (see CopilotMessages). */
export function markdownFromWebSearchResponse(data: WebSearchChatResponse): string {
  const answer = data.answer?.trim() || '_No answer text returned._';
  const payload = {
    sources: data.sources ?? [],
  };
  return [
    answer,
    '',
    WEB_SEARCH_SOURCES_BEGIN,
    JSON.stringify(payload),
    WEB_SEARCH_SOURCES_END,
  ].join('\n');
}
