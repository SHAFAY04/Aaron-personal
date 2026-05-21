/**
 * Normalizes FastAPI `/knowledge-base/ask` payloads for REST + Copilot tool text.
 * Embeds hidden JSON (see markers) so the UI can show answer text only and render
 * references (URL, name, pages) separately — same pattern as web search markers.
 */

/** Keep in sync with `frontend/.../copilotMessageMarkers.ts`. */
export const LANDWISE_KB_SOURCES_BEGIN = '<<<LANDWISE_KB_SOURCES>>>';
export const LANDWISE_KB_SOURCES_END = '<<<END_LANDWISE_KB_SOURCES>>>';

export type KnowledgeBaseSourceCitation = {
  documentName: string;
  url: string | null;
  pageLabel: string | null;
  excerpt: string;
};

const MIN_EXCERPT_CHARS = 24;
/** Max distinct **documents** after merge (not chunks). */
const MAX_CITATIONS = 4;
/** Keep chunks whose relevance_score is within this fraction of the best match. */
const RELATIVE_SCORE_FLOOR = 0.82;
/** When relative filtering yields nothing, keep only this many best-ranked chunks (pre-merge). */
const FALLBACK_TOP_K = 3;

/** Lexical gate: drop chunks with almost no token overlap with the user question (reduces unrelated sector PDFs). */
const QUERY_TOKEN_MIN_LEN = 3;
/** Minimum fraction of query tokens that must appear in excerpt + filename, OR absolute hit count. */
const QUERY_OVERLAP_RATIO = 0.22;
const QUERY_OVERLAP_MIN_HITS = 2;

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'are',
  'but',
  'not',
  'you',
  'all',
  'can',
  'her',
  'was',
  'one',
  'our',
  'out',
  'day',
  'get',
  'has',
  'him',
  'his',
  'how',
  'its',
  'may',
  'new',
  'now',
  'old',
  'see',
  'two',
  'who',
  'way',
  'use',
  'that',
  'this',
  'with',
  'from',
  'have',
  'been',
  'than',
  'into',
  'sale',
  'any',
]);

function pickString(o: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const v = o[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

function pickUrl(o: Record<string, unknown>): string | null {
  const keys = [
    'url',
    'document_url',
    'file_url',
    'link',
    'href',
    'source_url',
  ] as const;
  for (const k of keys) {
    const v = o[k];
    if (typeof v === 'string' && /^https?:\/\//i.test(v.trim())) return v.trim();
  }
  return null;
}

function pickPages(o: Record<string, unknown>): string | null {
  const a = o.page_numbers;
  if (Array.isArray(a)) {
    const nums = a.filter((n): n is number => typeof n === 'number');
    if (nums.length) return nums.join(', ');
  }
  const b = o.pageNumbers;
  if (Array.isArray(b)) {
    const nums = b.filter((n): n is number => typeof n === 'number');
    if (nums.length) return nums.join(', ');
  }
  if (typeof o.page === 'number') return String(o.page);
  if (typeof o.pages === 'string' && o.pages.trim()) return o.pages.trim();
  return null;
}

function pickExcerpt(o: Record<string, unknown>): string {
  for (const k of ['relevant_excerpt', 'excerpt', 'snippet', 'chunk']) {
    const v = o[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

function pickName(o: Record<string, unknown>): string {
  return (
    pickString(o, ['document_name', 'documentName', 'name', 'title']) || 'Document'
  );
}

function pickFileId(o: Record<string, unknown>): string | null {
  const raw = o.file_id ?? o.fileId;
  if (typeof raw === 'number' && Number.isFinite(raw)) return String(raw);
  if (typeof raw === 'string') {
    const t = raw.trim();
    return t.length ? t : null;
  }
  return null;
}

function pickRelevanceScore(o: Record<string, unknown>): number | null {
  const v = o.relevance_score ?? o.relevanceScore;
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  return null;
}

function normalizeDocGroupKey(documentName: string, fileId: string | null): string {
  if (fileId) return `id:${fileId}`;
  return `name:${documentName.trim().toLowerCase().replace(/\s+/g, ' ')}`;
}

/** Union page labels like "1, 2" and "2" → "1, 2". */
function mergePageLabels(a: string | null, b: string | null): string | null {
  const nums = new Set<number>();
  for (const part of [a, b]) {
    if (!part) continue;
    for (const piece of part.split(/[,;\s]+/)) {
      const n = parseInt(piece.replace(/\D/g, ''), 10);
      if (!Number.isNaN(n) && n > 0 && n < 10_000) nums.add(n);
    }
  }
  if (nums.size === 0) return a ?? b ?? null;
  return [...nums].sort((x, y) => x - y).join(', ');
}

function tokenizeQuery(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= QUERY_TOKEN_MIN_LEN && !STOPWORDS.has(t));
}

/**
 * True if the chunk text + filename plausibly matches the question (reduces off-topic sector reports).
 */
function passesQueryOverlap(
  userQuery: string | undefined,
  documentName: string,
  excerpt: string,
): boolean {
  if (!userQuery?.trim()) return true;
  const tokens = tokenizeQuery(userQuery);
  if (tokens.length === 0) return true;
  const hay = `${documentName}\n${excerpt}`.toLowerCase();
  let hits = 0;
  for (const t of tokens) {
    if (hay.includes(t)) hits++;
  }
  return (
    hits >= QUERY_OVERLAP_MIN_HITS ||
    hits / tokens.length >= QUERY_OVERLAP_RATIO
  );
}

type CitationInternal = KnowledgeBaseSourceCitation & {
  relevanceScore: number | null;
  fileId: string | null;
};

/** Collapse multiple chunks from the same upload into one citation (best score wins for excerpt; pages merged). */
function mergeChunksPerDocument(rows: CitationInternal[]): CitationInternal[] {
  const byKey = new Map<string, CitationInternal[]>();
  for (const r of rows) {
    const key = normalizeDocGroupKey(r.documentName, r.fileId);
    const list = byKey.get(key) ?? [];
    list.push(r);
    byKey.set(key, list);
  }

  const merged: CitationInternal[] = [];
  for (const [, group] of byKey) {
    group.sort((a, b) => {
      const sa = a.relevanceScore ?? -1;
      const sb = b.relevanceScore ?? -1;
      return sb - sa;
    });
    const best = group[0];
    let pageLabel = best.pageLabel;
    let url = best.url;
    for (let i = 1; i < group.length; i++) {
      pageLabel = mergePageLabels(pageLabel, group[i].pageLabel);
      if (!url && group[i].url) url = group[i].url;
    }
    merged.push({
      ...best,
      pageLabel,
      url,
      excerpt: best.excerpt,
      relevanceScore: best.relevanceScore,
    });
  }

  merged.sort((a, b) => {
    const sa = a.relevanceScore ?? -1;
    const sb = b.relevanceScore ?? -1;
    return sb - sa;
  });
  return merged;
}

export type NormalizeKnowledgeBaseOptions = {
  /** Original user question — tightens citations via token overlap with chunks. */
  userQuery?: string;
};

/**
 * Maps raw `/knowledge-base/ask` JSON into normalized citations.
 * - Score-relative filtering vs best chunk
 * - Merge chunks per document / file id (fixes duplicate PDF rows)
 * - Optional lexical overlap with user query (drops tangentially similar docs)
 */
export function normalizeKnowledgeBaseSources(
  data: unknown,
  options?: NormalizeKnowledgeBaseOptions,
): KnowledgeBaseSourceCitation[] {
  const userQuery = options?.userQuery?.trim();

  if (!data || typeof data !== 'object') return [];
  const d = data as Record<string, unknown>;
  const raw = Array.isArray(d.sources) ? d.sources : [];
  const candidates: CitationInternal[] = [];

  for (const row of raw) {
    if (!row || typeof row !== 'object') continue;
    const o = row as Record<string, unknown>;
    const excerpt = pickExcerpt(o);
    if (excerpt.trim().length < MIN_EXCERPT_CHARS) continue;

    const url = pickUrl(o);
    const pageLabel = pickPages(o);
    const documentName = pickName(o);
    const relevanceScore = pickRelevanceScore(o);
    const fileId = pickFileId(o);

    candidates.push({
      documentName,
      url,
      pageLabel,
      excerpt,
      relevanceScore,
      fileId,
    });
  }

  if (candidates.length === 0) return [];

  candidates.sort((a, b) => {
    const sa = a.relevanceScore;
    const sb = b.relevanceScore;
    if (sa === null && sb === null) return 0;
    if (sa === null) return 1;
    if (sb === null) return -1;
    return sb - sa;
  });

  const numericScores = candidates
    .map((c) => c.relevanceScore)
    .filter((s): s is number => s !== null);
  let filtered = candidates;
  if (numericScores.length > 0) {
    const maxScore = Math.max(...numericScores);
    if (maxScore > 0) {
      const floor = maxScore * RELATIVE_SCORE_FLOOR;
      filtered = candidates.filter(
        (c) => c.relevanceScore !== null && c.relevanceScore >= floor,
      );
    }
  }
  if (filtered.length === 0) {
    filtered = candidates.slice(0, FALLBACK_TOP_K);
  }

  let merged = mergeChunksPerDocument(filtered);

  if (userQuery) {
    merged = merged.filter((c) =>
      passesQueryOverlap(userQuery, c.documentName, c.excerpt),
    );
  }

  /** If overlap removed everything, fall back to merged list without overlap (still score-filtered + per-doc). */
  if (merged.length === 0 && userQuery) {
    merged = mergeChunksPerDocument(filtered);
  }

  const out: KnowledgeBaseSourceCitation[] = [];
  for (const c of merged.slice(0, MAX_CITATIONS)) {
    out.push({
      documentName: c.documentName,
      url: c.url,
      pageLabel: c.pageLabel,
      excerpt: c.excerpt,
    });
  }
  return out;
}

export type KnowledgeBaseAskApiResponse = {
  answer: string;
  sources: KnowledgeBaseSourceCitation[];
};

export type BuildKnowledgeBaseAskApiOptions = NormalizeKnowledgeBaseOptions;

export function formatKnowledgeBaseCopilotToolMarkdown(
  answer: string,
  sources: KnowledgeBaseSourceCitation[],
): string {
  const body = answer.trim() || '_No answer in knowledge-base response._';
  const payload = {
    sources: sources.map((s) => ({
      documentName: s.documentName,
      url: s.url,
      pageLabel: s.pageLabel,
      excerpt: s.excerpt,
    })),
  };
  return [
    body,
    '',
    LANDWISE_KB_SOURCES_BEGIN,
    JSON.stringify(payload),
    LANDWISE_KB_SOURCES_END,
  ].join('\n');
}

/** REST + any consumer: clean `answer` and **relevant** `sources` only (no hidden tool string). */
export function buildKnowledgeBaseAskApiResponse(
  data: unknown,
  options?: BuildKnowledgeBaseAskApiOptions,
): KnowledgeBaseAskApiResponse {
  const d = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
  const answerRaw =
    typeof d.answer === 'string'
      ? d.answer.trim()
      : typeof data === 'string'
        ? data.trim()
        : '';
  const sources = normalizeKnowledgeBaseSources(data, {
    userQuery: options?.userQuery,
  });
  return {
    answer: answerRaw || '_No answer in knowledge-base response._',
    sources,
  };
}
