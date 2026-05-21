import {
  webSearchChatRequest,
  type WebSearchChatResponse,
  type WebSearchChatRequestOptions,
} from "@/modules/websearch-chat/api";

/**
 * Arguments for `POST /websearch/chat` — one object drives the whole request
 * (composer, CopilotKit frontend action, or any other caller).
 * No property id; fully open-ended web Q&A.
 */
export type OpenWebSearchChatArgs = {
  query: string;
  conversationContext?: string;
  /** When true, Nest may merge market-context document RAG. Default: false (open web only). */
  includeInternalDocuments?: boolean;
};

/**
 * Executes the Nest web-search chat API from structured args.
 * Shared by the property composer and the `runFreeFormWebSearch` Copilot action.
 */
export async function runOpenWebSearchChat(
  args: OpenWebSearchChatArgs,
): Promise<WebSearchChatResponse> {
  const q = args.query?.trim() ?? "";
  if (!q) {
    return {
      answer: "Please provide a non-empty query for web search.",
      sources: [],
    };
  }

  const includeKb = args.includeInternalDocuments === true;
  const options: WebSearchChatRequestOptions | undefined = includeKb
    ? undefined
    : { includeInternalDocuments: false };

  return webSearchChatRequest(
    q,
    args.conversationContext?.trim() || undefined,
    options,
  );
}
