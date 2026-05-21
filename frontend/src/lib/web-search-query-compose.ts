import { collectUserMessageBodies } from "@/lib/copilot-chat-transcript";

const MAX_QUERY_CHARS = 6000;

/** US-style ZIP or street-ish / coords heuristics for pasted address blocks. */
export function looksLikeAddressOrLocationBlob(text: string): boolean {
  const t = text.trim();
  if (t.length < 8) return false;
  if (/\b\d{5}(?:-\d{4})?\b/.test(t)) return true;
  if (/\b(?:suite|ste|unit|#|apt|bldg|floor|fl)\b\.?/i.test(t)) return true;
  if (/\d+\s+[A-Za-z0-9.'\s-]+(?:street|st|avenue|ave|road|rd|drive|dr|lane|ln|blvd|way|court|ct|circle|cir|plaza|pl)\b/i.test(t)) {
    return true;
  }
  if (/^\s*-?\d{1,3}\.\d+\s*,\s*-?\d{1,3}\.\d+\s*$/.test(t)) return true;
  return false;
}

/**
 * Rejects corrections / take-backs so they never merge into a bogus query
 * (e.g. "what about this one" + "no no this").
 */
export function isLikelyMetaOrCorrection(text: string): boolean {
  const t = text.trim();
  if (!t) return true;
  const lower = t.toLowerCase();
  if (t.length <= 120) {
    if (
      /^(no no|nope|nah|uh no|sorry[, ]|wait[, ]|actually[, ]|ignore|scratch|wrong|cancel|nevermind|never mind|forget that|disregard)/i.test(
        lower,
      )
    ) {
      return true;
    }
    if (/^(no|yes|ok|okay|yep|nope)\s*[!?.]*$/i.test(lower)) return true;
  }
  return false;
}

function hasFollowUpCueInPriorQuestion(prev: string): boolean {
  return (
    /\b(this address|this property|the property|the building|that building|that address|the parcel|the lot|following (?:property|address|parcel|lot))\b/i.test(
      prev,
    ) ||
    /\b(this|that|these|those|the same|above|below|here|it|them)\b/i.test(prev) ||
    /\b(what do you know|what can you (?:say|tell)|tell me about|do you know (?:anything )?about|look up|search (?:for )?)\b/i.test(
      prev,
    ) ||
    /\bwhat about (?:the|this|that|these|those|it)\b/i.test(prev)
  );
}

function shouldMergeLatestWithPreviousUserTurn(
  previousUser: string,
  latest: string,
): boolean {
  const prev = previousUser.trim();
  const cur = latest.trim();
  if (!prev || !cur || prev === cur) return false;

  if (isLikelyMetaOrCorrection(cur)) return false;

  if (cur.length <= 600 && looksLikeAddressOrLocationBlob(cur)) {
    return true;
  }

  if (cur.length <= 360 && hasFollowUpCueInPriorQuestion(prev)) {
    return true;
  }

  if (cur.length <= 200 && prev.length <= 800 && hasFollowUpCueInPriorQuestion(prev)) {
    return true;
  }

  return false;
}

/**
 * Builds the `query` string for `POST /websearch/chat`.
 *
 * **Scope:** At most **two** user turns are ever merged: the **immediately
 * previous** user message in the thread plus the **latest** send, and only when
 * `shouldMergeLatestWithPreviousUserTurn` says the latest looks like a follow-up
 * (e.g. pasted address/ZIP/street) or a short continuation to a deictic question.
 * Older user messages stay out of `query`; they can still appear in
 * `conversationContext` from the transcript builder.
 *
 * So a burst of unrelated questions does **not** concatenate into one giant query;
 * each send is normally just that send, unless the prior bubble + latest match
 * the follow-up heuristic.
 */
export function composeWebSearchQuery(
  messages: readonly unknown[],
  latestUserText: string,
): string {
  const latest = latestUserText.trim();
  if (!latest) return "";

  const priorUsers = collectUserMessageBodies(messages);
  if (priorUsers.length === 0) {
    return latest.slice(0, MAX_QUERY_CHARS);
  }

  const prev = priorUsers[priorUsers.length - 1];
  if (prev === latest) {
    return latest.slice(0, MAX_QUERY_CHARS);
  }

  if (!shouldMergeLatestWithPreviousUserTurn(prev, latest)) {
    return latest.slice(0, MAX_QUERY_CHARS);
  }

  const merged = `${prev}\n\n${latest}`.trim();
  if (merged.length <= MAX_QUERY_CHARS) return merged;
  return merged.slice(-MAX_QUERY_CHARS).trim();
}
