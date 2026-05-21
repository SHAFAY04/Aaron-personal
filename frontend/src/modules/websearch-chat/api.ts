import api from '@/utils/axios';

export interface WebSearchSource {
  title: string;
  url: string;
  snippet?: string;
}

export interface WebSearchChatResponse {
  answer: string;
  sources: WebSearchSource[];
}

export type WebSearchChatRequestOptions = {
  /** When false, Nest skips parallel market-context document RAG. Default: true. */
  includeInternalDocuments?: boolean;
};

/** Nest `POST /websearch/chat` — browse + synthesized answer + links (+ optional parallel KB). */
export async function webSearchChatRequest(
  query: string,
  conversationContext?: string,
  options?: WebSearchChatRequestOptions,
): Promise<WebSearchChatResponse> {
  const payload: {
    query: string;
    conversationContext?: string;
    includeInternalDocuments?: boolean;
  } = {
    query: query.trim(),
  };
  const ctx = conversationContext?.trim();
  if (ctx) payload.conversationContext = ctx;
  if (options?.includeInternalDocuments === false) {
    payload.includeInternalDocuments = false;
  }

  /** Axios interceptor returns `response.data` — cast for accurate typing. */
  return api.post('/websearch/chat', payload) as Promise<WebSearchChatResponse>;
}
