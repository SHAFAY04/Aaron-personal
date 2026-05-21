/**
 * Heuristic: skip expensive parallel document RAG for obvious no-context openers.
 * Tune here only — used by `WebsearchService` when combining web + KB.
 */
const CASUAL_ONLY = /^\s*(hi|hey|hello|yo|sup|hiya|thanks|thank you|thx|ty|bye|goodbye|cya|ok|okay|sure|got it)\b[\s!?.]*$/i;

export function isLikelyCasualOnlyWebQuery(query: string): boolean {
  const q = query.trim();
  if (q.length <= 2) return true;
  if (CASUAL_ONLY.test(q)) return true;
  return false;
}
