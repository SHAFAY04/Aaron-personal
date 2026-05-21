/**
 * Heuristic: should we show “Searching documents…” vs generic composing?
 * Avoid firing on greetings / trivial chat; prefer substantive or KB-flavored asks.
 */

const GREETING_ONLY =
  /^(hi|hey|hello|thanks|thank you|bye|ok|sure|yes|no)[\s!.?]*$/i;

/** Tokens / patterns that often imply org PDFs could help (not exhaustive). */
const KB_HINT =
  /\b(upload|pdf|docx?\b|brochure|offering|(?:^|\s)om\b|memo|deck|report|listing|asking|cap\s*rate|noi\b|rent\s*roll|submarket|demographic|trade\s*area|tenant|anchor|(?:square\s*)?feet|sq\.?\s*ft|\bacres?\b|second[\s-]?gen|restaurant|retail|industrial|multifamily|shopping\s*center|parcel|zoning|underwrit|pro\s*forma)\b/i;

export function userMessageSuggestsKnowledgeBase(userText: string): boolean {
  const t = userText.trim();
  if (t.length < 12) return false;
  if (GREETING_ONLY.test(t)) return false;
  if (KB_HINT.test(t)) return true;
  /** Longer free-form research questions often deserve a KB pass. */
  if (t.length >= 56) return true;
  return false;
}
