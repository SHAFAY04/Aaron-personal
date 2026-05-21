import { z } from "zod";
import { markdownFromWebSearchResponse } from "@/components/common/copilot/formatAssistantPayload";
import { evaluateWebSearchDispatch } from "@/lib/web-search-dispatch";
import { runOpenWebSearchChat } from "@/modules/websearch-chat/runOpenWebSearchChat";

const MAX_TOOL_RESULT_CHARS = 14_000;

/**
 * Zod schema for `useFrontendTool` / `runFreeFormWebSearch`.
 * Only `query` is sent to `POST /websearch/chat` — the model must fold thread context into this string.
 */
export const runFreeFormWebSearchParametersSchema = z.object({
  query: z
    .string()
    .min(1, "query is required")
    .describe(
      "Single self-contained web search string for the API `query` field. Include addresses and disambiguation. Match user intent: for broad property/public-record research use a rich query (ownership, title hints, liens, permits, taxes, zoning disputes, environmental, news, market context, etc.) — do not default to a minimal checklist of fields unless the user asked for only those items.",
    ),
});

export type FreeFormWebSearchParameters = z.infer<
  typeof runFreeFormWebSearchParametersSchema
>;

/**
 * Agent / frontend-tool handler: gate → `runOpenWebSearchChat` → compact string for the model.
 */
export async function executeFreeFormWebSearchTool(
  input: FreeFormWebSearchParameters,
): Promise<string> {
  const parsed = runFreeFormWebSearchParametersSchema.safeParse(input);
  if (!parsed.success) {
    return `Invalid parameters: ${parsed.error.flatten().formErrors.join(", ")}`;
  }
  const { query } = parsed.data;

  const dispatch = evaluateWebSearchDispatch([], query.trim(), undefined);
  if (dispatch.kind === "clarify") {
    return dispatch.assistantMarkdown;
  }

  const data = await runOpenWebSearchChat({
    query: dispatch.query,
    includeInternalDocuments: false,
  });
  /** Embeds `<<<LANDWISE_WEB_SEARCH_SOURCES>>>` JSON so `EnhancedAssistantMessage` can show chip UI. */
  const out = markdownFromWebSearchResponse(data);
  return out.length > MAX_TOOL_RESULT_CHARS
    ? `${out.slice(0, MAX_TOOL_RESULT_CHARS)}…`
    : out;
}
