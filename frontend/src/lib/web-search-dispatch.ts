import {
  composeWebSearchQuery,
  isLikelyMetaOrCorrection,
  looksLikeAddressOrLocationBlob,
} from "@/lib/web-search-query-compose";

export type WebSearchDispatch =
  | { kind: "invoke"; query: string }
  | { kind: "clarify"; assistantMarkdown: string };

/** Recent transcript slice might still contain an address even when the latest line is vague. */
function transcriptLooksGrounded(ctx: string): boolean {
  const t = ctx.trim();
  if (!t) return false;
  if (/\b\d{5}(?:-\d{4})?\b/.test(t)) return true;
  if (
    /\d+\s+[A-Za-z0-9][A-Za-z0-9.'\s-]{2,}\s+(?:st|street|ave|avenue|rd|road|dr|drive|ln|lane|blvd|way|ct|court|cir|circle|pl|plaza)\b/i.test(
      t,
    )
  ) {
    return true;
  }
  if (/\b(?:AR|TX|OK|MO|KS)\b.*\b\d{5}\b|\b\d{5}\b.*\b(?:AR|TX|OK|MO|KS)\b/i.test(t)) {
    return true;
  }
  return false;
}

/** Latest line is only deictics — web search would burn tokens without a subject. */
function isUltraVagueLocationAsk(latest: string): boolean {
  const t = latest.trim();
  if (t.length >= 90) return false;
  return (
    /^(what about )?(this|that|it|this one|that one|the same one)\??$/i.test(t) ||
    /^(the )?(property|address|building|parcel|lot)\??$/i.test(t)
  );
}

/**
 * Gate before `POST /websearch/chat`: either return a concrete `query` or ask the user
 * for missing info (no API call — saves tokens).
 *
 * Mirrors what you’d do in a CopilotKit frontend action handler: validate args, then fetch.
 */
export function evaluateWebSearchDispatch(
  messages: readonly unknown[],
  latestUserText: string,
  conversationContext?: string,
): WebSearchDispatch {
  const latest = latestUserText.trim();
  if (!latest) {
    return {
      kind: "clarify",
      assistantMarkdown:
        "_Nothing to search._ Type a question or paste an address to look up on the web.",
    };
  }

  if (isLikelyMetaOrCorrection(latest)) {
    return {
      kind: "clarify",
      assistantMarkdown:
        "_Skipping web search._ Tell me what you want looked up (full question or address). Say **cancel** isn’t needed — just send your real query when ready.",
    };
  }

  const ctx = conversationContext?.trim() ?? "";
  const grounded = transcriptLooksGrounded(ctx);

  if (
    isUltraVagueLocationAsk(latest) &&
    !looksLikeAddressOrLocationBlob(latest) &&
    !grounded
  ) {
    return {
      kind: "clarify",
      assistantMarkdown:
        "_Need a concrete subject._ Paste the **street, city, state** (and ZIP if you have it), or ask a clear standalone question so the web search isn’t guessing from pronouns alone.",
    };
  }

  const query = composeWebSearchQuery(messages, latest);
  return { kind: "invoke", query };
}
