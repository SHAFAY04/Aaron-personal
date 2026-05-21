import {
  isEmptyValue,
  normalizeDate,
  normalizeText,
  normalizeCurrency,
} from './value-normalizer';
import { getMatcherForField } from './field-type-registry';
import { ensurePropertyDetailCoreLayout } from './property-detail-core-layout.helper';
import {
  DATABASE_REFERENCE,
  groupHasTaggedLeaves,
  isTaggedLeafContainer,
  unwrapCoreScalar,
  wrapTaggedScalar,
} from './property-view-reference.helper';

// ─── Enums & Interfaces ────────────────────────────────────

export enum ConflictStatusEnum {
  MATCH = 'match',
  CONFLICT = 'conflict',
  WEB_ONLY = 'web_only',
  DB_ONLY = 'db_only',
}

/** Provenance for one side of a conflict (aligned with tagged `reference` / FieldReferenceDto). */
export interface ConflictReference {
  mediaId?: number | null;
  link?: string | null;
  chip?: string | null;
}

export interface ConflictValueEntry {
  tag: string;
  value: string;
  /** Source link / chip / mediaId for this tag’s value (optional for legacy stored rows). */
  reference?: ConflictReference;
}

export interface ConflictEntry {
  key: string;
  values: ConflictValueEntry[];
  status: ConflictStatusEnum;
}

/** @internal — used only during multi-source comparison; never exposed on the API. */
export interface ChainOfTitleRecordComparison {
  recordStatus: ConflictStatusEnum;
  fields: ConflictEntry[];
}

/**
 * One source's slice of chain-of-title as it appears in conflicts.chainOfTitle.
 * Each entry's fields are plain strings (not tagged scalars).
 */
export interface ChainOfTitleSourceBlock {
  tag: string;
  reference: ConflictReference;
  data: Record<string, string>[];
}

export class ConflictsResult {
  fields: ConflictEntry[];
  chainOfTitle?: ChainOfTitleSourceBlock[];
}

export interface TaggedSource {
  tag: string;
  data: Record<string, any>;
  /**
   * When `core` cells are plain (e.g. Web scraper, OCR), attach one reference for this
   * source (assessor URL, document presigned link, etc.). Database may omit and use per-cell refs.
   */
  sourceReference?: ConflictReference;
}

export interface TaggedChainSource {
  tag: string;
  chain: any[];
  sourceReference?: ConflictReference;
}

function referenceFromTaggedRaw(raw: unknown): ConflictReference | undefined {
  if (!isTaggedLeafContainer(raw)) return undefined;
  const ref = (raw as { reference: Record<string, unknown> }).reference;
  if (!ref || typeof ref !== 'object' || Array.isArray(ref)) return undefined;
  const out: ConflictReference = {};
  if (
    'mediaId' in ref &&
    (typeof ref.mediaId === 'number' || ref.mediaId === null)
  ) {
    out.mediaId = ref.mediaId === null ? null : ref.mediaId;
  }
  if ('link' in ref) {
    const l = ref.link;
    if (l === null || l === undefined) {
      out.link = null;
    } else if (typeof l === 'string' || typeof l === 'number') {
      out.link = String(l);
    }
  }
  if ('chip' in ref && ref.chip !== null && ref.chip !== undefined) {
    const c = ref.chip;
    if (typeof c === 'string' || typeof c === 'number') {
      out.chip = String(c);
    }
  }
  if (out.chip == null && out.link == null && out.mediaId === undefined) {
    return undefined;
  }
  return out;
}

/**
 * Reference shown next to a conflict value: prefer the cell’s own tagged `reference`,
 * else the source-level reference (Web assessor / document), else Database default.
 */
export function resolveConflictReference(
  rawCell: unknown,
  tag: string,
  sourceReference?: ConflictReference,
): ConflictReference {
  const fromCell = referenceFromTaggedRaw(rawCell);
  if (
    fromCell &&
    (fromCell.chip != null ||
      fromCell.link != null ||
      fromCell.mediaId !== undefined)
  ) {
    return { ...fromCell };
  }
  if (sourceReference) {
    return { ...sourceReference };
  }
  if (tag === 'Database') {
    return { ...DATABASE_REFERENCE };
  }
  return { chip: tag, link: null, mediaId: null };
}

// ─── Constants ──────────────────────────────────────────────

/**
 * Groups under `core` to compare field-by-field.
 * chainOfTitle is under `core` but has its own comparison path.
 */
const COMPARABLE_GROUPS = [
  'basicInfo',
  // 'lastTransactionDetails',
  'location',
  'lotInformation',
  'zoningInformation',
  'assessmentAndTaxInformation',
  'mortgageInformation',
] as const;

/**
 * Fields that should never appear as conflicts — they are core identity
 * properties whose Database value is always authoritative.
 */
const CONFLICT_EXEMPT_FIELDS = new Set([
  'core.location.address',
  'core.location.county',
  'core.location.city',
  'core.location.state',
  'core.location.censusBlock',
  'core.location.censusTract',
  'core.location.county',
  'core.basicInfo.latitude',
  'core.basicInfo.longitude',
  'core.basicInfo.parcelId',
]);

/** Normalize legacy conflict keys (`basicInfo.x`) to `core.basicInfo.x`. */
export function normalizeConflictFieldKey(key: string): string {
  if (key.startsWith('core.')) return key;
  const firstDot = key.indexOf('.');
  if (firstDot === -1) return key;
  const group = key.slice(0, firstDot);
  if ((COMPARABLE_GROUPS as readonly string[]).includes(group)) {
    return `core.${key}`;
  }
  return key;
}

function cloneDataForConflictCompare(
  data: Record<string, any> | null | undefined,
): Record<string, any> {
  const copy = { ...(data ?? {}) };
  ensurePropertyDetailCoreLayout(copy);
  return copy;
}

const CHAIN_FIELDS = [
  'date',
  'seller',
  'buyer',
  'price',
  'instrument',
  'source',
  'transactionType',
  'purchaseMethod',
] as const;

// ─── Backward-compat normalizer for stored conflicts ───────

/**
 * Normalizes old-format conflict entries (flat dbValue/webValue) into
 * the new values[] array format. Handles both old and new formats.
 */
export function normalizeStoredConflictEntry(entry: any): ConflictEntry {
  if (entry.values && Array.isArray(entry.values)) {
    return {
      ...(entry as ConflictEntry),
      key: normalizeConflictFieldKey((entry as ConflictEntry).key),
    };
  }
  // Old format: { key, dbValue, webValue, status }
  return {
    key: normalizeConflictFieldKey(entry.key),
    status: entry.status,
    values: [
      { tag: 'Database', value: entry.dbValue ?? '' },
      { tag: 'Web', value: entry.webValue ?? '' },
    ],
  };
}

// export function normalizeStoredConflicts(stored: any): ConflictsResult {
//   if (!stored) return { fields: [] };

//   const rawChain: any[] = stored.chainOfTitle ?? [];

//   // Support both legacy cluster format and new source-block format.
//   let chainOfTitle: ChainOfTitleSourceBlock[] | undefined;
//   if (rawChain.length > 0) {
//     if ('tag' in rawChain[0] && 'data' in rawChain[0]) {
//       // Already new source-block format
//       chainOfTitle = rawChain as ChainOfTitleSourceBlock[];
//     } else {
//       // Legacy cluster format — drop it; callers will rebuild from sources
//       chainOfTitle = [];
//     }
//   }

//   return {
//     fields: (stored.fields ?? []).map(normalizeStoredConflictEntry),
//     chainOfTitle,
//   };
// }

// ─── Multi-source field conflict detection ──────────────────

/**
 * Detects field-level conflicts across N tagged data sources.
 *
 * For each field in each comparable group:
 * 1. Collect all non-empty values from all sources (with tags).
 * 2. If existingConflicts has an entry for this field, merge existing
 *    tagged values with new source values (update if tag already present).
 * 3. Determine if all non-empty values match (using type-aware normalization).
 * 4. If ≥2 distinct values → CONFLICT entry with all tagged values.
 *
 * This function is pure — it does NOT mutate any source data.
 */
export function detectMultiSourceFieldConflicts(
  sources: TaggedSource[],
  existingConflicts: ConflictEntry[] = [],
): ConflictEntry[] {
  const wrappedSources: TaggedSource[] = sources.map((s) => ({
    tag: s.tag,
    data: cloneDataForConflictCompare(s.data),
    sourceReference: s.sourceReference,
  }));

  const conflicts: ConflictEntry[] = [];
  const existingByKey = new Map<string, ConflictEntry>();
  for (const ec of existingConflicts) {
    const nk = normalizeConflictFieldKey(ec.key);
    existingByKey.set(nk, { ...ec, key: nk });
  }

  for (const group of COMPARABLE_GROUPS) {
    const allKeys = new Set<string>();
    for (const source of wrappedSources) {
      const grp = source.data?.core?.[group];
      if (grp && typeof grp === 'object') {
        Object.keys(grp).forEach((k) => allKeys.add(k));
      }
    }

    for (const ec of existingConflicts) {
      const nk = normalizeConflictFieldKey(ec.key);
      const rest = nk.startsWith('core.') ? nk.slice(5) : nk;
      const dotIdx = rest.indexOf('.');
      if (dotIdx === -1) continue;
      if (rest.slice(0, dotIdx) === group) {
        allKeys.add(rest.slice(dotIdx + 1));
      }
    }

    for (const key of allKeys) {
      const fieldKey = `core.${group}.${key}`;

      if (CONFLICT_EXEMPT_FIELDS.has(fieldKey)) continue;

      type TagVal = { value: string; reference: ConflictReference };
      const tagData = new Map<string, TagVal>();
      for (const source of wrappedSources) {
        const raw = source.data?.core?.[group]?.[key];
        const val = unwrapCoreScalar(raw);
        if (!isEmptyValue(val)) {
          tagData.set(source.tag, {
            value: String(val),
            reference: resolveConflictReference(
              raw,
              source.tag,
              source.sourceReference,
            ),
          });
        }
      }

      const existing = existingByKey.get(fieldKey);
      if (existing) {
        for (const ev of existing.values) {
          if (!tagData.has(ev.tag) && ev.value !== '') {
            tagData.set(ev.tag, {
              value: ev.value,
              reference:
                ev.reference ??
                resolveConflictReference(undefined, ev.tag, undefined),
            });
          }
        }
      }

      if (tagData.size < 2) continue;

      const matcher = getMatcherForField(fieldKey);
      const entries = Array.from(tagData.entries());
      let allMatch = true;
      for (let i = 1; i < entries.length; i++) {
        if (!matcher(entries[0][1].value, entries[i][1].value)) {
          allMatch = false;
          break;
        }
      }

      if (!allMatch) {
        conflicts.push({
          key: fieldKey,
          status: ConflictStatusEnum.CONFLICT,
          values: entries.map(([tag, vr]) => ({
            tag,
            value: vr.value,
            reference: vr.reference,
          })),
        });
      }
    }
  }

  return conflicts;
}

// ─── Auto-fill non-conflicting values ──────────────────────

/**
 * Fills empty fields in the primary source from other sources.
 * Only fills when:
 * - The primary value is empty
 * - The field is NOT in the conflict list
 * - At least one other source has a non-empty value
 *
 * When multiple non-conflicting sources have values for the same
 * empty primary field, the first non-empty value wins.
 */
export function applyNonConflictingValues(
  primary: Record<string, any>,
  sources: TaggedSource[],
  conflicts: ConflictEntry[],
): void {
  ensurePropertyDetailCoreLayout(primary);
  const conflictKeys = new Set(
    conflicts.map((c) => normalizeConflictFieldKey(c.key)),
  );

  const wrappedSources: TaggedSource[] = sources.map((s) => ({
    tag: s.tag,
    data: cloneDataForConflictCompare(s.data),
    sourceReference: s.sourceReference,
  }));

  for (const group of COMPARABLE_GROUPS) {
    const allKeys = new Set<string>();
    for (const source of wrappedSources) {
      const grp = source.data?.core?.[group];
      if (grp && typeof grp === 'object') {
        Object.keys(grp).forEach((k) => allKeys.add(k));
      }
    }

    for (const key of allKeys) {
      const fieldKey = `core.${group}.${key}`;
      if (conflictKeys.has(fieldKey)) continue;

      const primaryGroup: Record<string, any> | undefined =
        primary.core?.[group];
      const primaryVal = unwrapCoreScalar(primaryGroup?.[key]);
      if (!isEmptyValue(primaryVal)) continue;

      const assignTagged = groupHasTaggedLeaves(primaryGroup);

      for (const source of wrappedSources) {
        const val = unwrapCoreScalar(source.data?.core?.[group]?.[key]);
        if (!isEmptyValue(val)) {
          if (!primary.core[group]) {
            primary.core[group] = {};
          }
          primary.core[group][key] = assignTagged ? wrapTaggedScalar(val) : val;
          break;
        }
      }
    }
  }
}

// ─── Auto-fill non-conflicting chain-of-title records ──────

function wrapMergedChainField(v: ConflictValueEntry | undefined) {
  const s = v?.value ?? '';
  const ref = v?.reference;
  if (
    ref &&
    (ref.chip != null || ref.link != null || ref.mediaId !== undefined)
  ) {
    return wrapTaggedScalar(s, {
      mediaId: ref.mediaId ?? null,
      link: ref.link ?? null,
      chip: ref.chip ?? null,
    });
  }
  return wrapTaggedScalar(s);
}

/**
 * Filters chain-of-title conflicts, keeping only actual conflicts.
 * Non-conflicting records (recordStatus === MATCH) are merged into the
 * primary chainOfTitle when the primary doesn't already have them.
 *
 * A record is considered "already in primary" if any of its tagged values
 * come from the primary tag (default "Database").
 *
 * Returns only the chain records that have real conflicts.
 */
export function applyNonConflictingChainRecords(
  primaryChain: any[],
  chainConflicts: ChainOfTitleRecordComparison[],
  primaryTag: string = 'Database',
): ChainOfTitleRecordComparison[] {
  const remaining: ChainOfTitleRecordComparison[] = [];

  for (const comparison of chainConflicts) {
    if (comparison.recordStatus === ConflictStatusEnum.CONFLICT) {
      remaining.push(comparison);
      continue;
    }

    // MATCH record — check if primary already has it
    const hasPrimarySource = comparison.fields.some((f) =>
      f.values.some((v) => v.tag === primaryTag && v.value !== ''),
    );

    if (hasPrimarySource) {
      // Primary already has this record, nothing to merge — just drop from conflicts
      continue;
    }

    // Primary doesn't have this record — build a chain entry from first non-primary source
    const entry: Record<string, unknown> = {};
    for (const field of comparison.fields) {
      const nonEmpty = field.values.find((v) => v.value !== '');
      entry[field.key] = wrapMergedChainField(nonEmpty);
    }
    primaryChain.push(entry);
  }

  return remaining;
}

// ─── Strip conflicting fields ──────────────────────────────

/**
 * Removes fields that are in conflict from the response groups so the
 * frontend detail tab never shows unresolved conflicting values.
 * The values are still available in the conflicts array for the conflicts tab.
 */
export function stripConflictingFieldsFromResponse(
  response: Record<string, any>,
  conflicts: ConflictEntry[],
): void {
  ensurePropertyDetailCoreLayout(response);
  for (const conflict of conflicts) {
    if (conflict.status !== ConflictStatusEnum.CONFLICT) continue;
    const fullKey = normalizeConflictFieldKey(conflict.key);
    if (!fullKey.startsWith('core.')) continue;
    const withoutCore = fullKey.slice(5);
    const dotIdx = withoutCore.indexOf('.');
    if (dotIdx === -1) continue;
    const groupKey = withoutCore.slice(0, dotIdx);
    const fieldKey = withoutCore.slice(dotIdx + 1);
    const group = response.core?.[groupKey];
    if (group && typeof group === 'object' && fieldKey in group) {
      delete group[fieldKey];
    }
  }
}

// ─── Source removal helpers ─────────────────────────────────

export interface FieldRemovalResult {
  /** Conflict entries that still have 2+ sources after removal. */
  remaining: ConflictEntry[];
  /** Entries that were auto-resolved (< 2 sources left). Each carries the
   *  surviving value that should be restored into the primary data. */
  resolved: { key: string; value: string }[];
}

/**
 * Remove a source tag from field-level conflicts.
 *
 * - Strips all `ConflictValueEntry` items matching `tagToRemove`.
 * - Recalculates each entry's status after removal.
 * - Entries with < 2 remaining values are auto-resolved and returned
 *   separately so the caller can restore the surviving value.
 */
export function removeSourceFromFieldConflicts(
  conflicts: ConflictEntry[],
  tagToRemove: string,
): FieldRemovalResult {
  const remaining: ConflictEntry[] = [];
  const resolved: { key: string; value: string }[] = [];

  for (const entry of conflicts) {
    const kept = entry.values.filter((v) => v.tag !== tagToRemove);

    // If fewer than 2 values remain, the conflict is auto-resolved
    if (kept.length < 2) {
      // Capture the surviving non-empty value so it can be restored
      const survivor = kept.find((v) => v.value !== '');
      if (survivor) {
        resolved.push({ key: entry.key, value: survivor.value });
      }
      continue;
    }

    // Recalculate status
    const nonEmpty = kept.filter((v) => v.value !== '');
    let status: ConflictStatusEnum;

    if (nonEmpty.length <= 1) {
      status = ConflictStatusEnum.MATCH;
    } else {
      const matcher = getMatcherForField(entry.key);
      let allMatch = true;
      for (let i = 1; i < nonEmpty.length; i++) {
        if (!matcher(nonEmpty[0].value, nonEmpty[i].value)) {
          allMatch = false;
          break;
        }
      }
      status = allMatch
        ? ConflictStatusEnum.MATCH
        : ConflictStatusEnum.CONFLICT;
    }

    remaining.push({ key: entry.key, values: kept, status });
  }

  return { remaining, resolved };
}

/**
 * Remove a source tag from chain-of-title conflicts.
 *
 * - Strips tagged records from each comparison cluster.
 * - Recalculates field-level and record-level status after removal.
 * - Drops clusters that have < 2 remaining source tags (auto-resolved).
 */
export function removeSourceFromChainConflicts(
  chainConflicts: ChainOfTitleRecordComparison[],
  tagToRemove: string,
): ChainOfTitleRecordComparison[] {
  const result: ChainOfTitleRecordComparison[] = [];

  for (const comparison of chainConflicts) {
    // Remove the tag's values from each field
    const updatedFields: ConflictEntry[] = [];
    for (const field of comparison.fields) {
      const remaining = field.values.filter((v) => v.tag !== tagToRemove);
      updatedFields.push({ ...field, values: remaining });
    }

    // Determine how many distinct source tags remain
    const remainingTags = new Set<string>();
    for (const field of updatedFields) {
      for (const v of field.values) {
        remainingTags.add(v.tag);
      }
    }

    // If fewer than 2 sources remain, cluster is auto-resolved — drop it
    if (remainingTags.size < 2) continue;

    // Recalculate status for each field
    const recalcFields: ConflictEntry[] = updatedFields.map((field) => {
      const nonEmpty = field.values.filter((v) => v.value !== '');
      let status: ConflictStatusEnum;

      if (nonEmpty.length <= 1) {
        status = ConflictStatusEnum.MATCH;
      } else {
        const matcher = getMatcherForField(`chainOfTitle.${field.key}`);
        let allMatch = true;
        for (let i = 1; i < nonEmpty.length; i++) {
          if (!matcher(nonEmpty[0].value, nonEmpty[i].value)) {
            allMatch = false;
            break;
          }
        }
        status = allMatch
          ? ConflictStatusEnum.MATCH
          : ConflictStatusEnum.CONFLICT;
      }

      return { key: field.key, values: field.values, status };
    });

    const hasAnyConflict = recalcFields.some(
      (f) => f.status === ConflictStatusEnum.CONFLICT,
    );

    result.push({
      recordStatus: hasAnyConflict
        ? ConflictStatusEnum.CONFLICT
        : ConflictStatusEnum.MATCH,
      fields: recalcFields,
    });
  }

  return result;
}

// ─── Multi-source chain-of-title conflict detection ────────

interface TaggedRecord {
  tag: string;
  record: any;
  sourceReference?: ConflictReference;
}

interface RecordCluster {
  normalizedDate: string | null;
  normalizedBuyer: string | null;
  records: TaggedRecord[];
}

/**
 * Tries to find a matching cluster for a record.
 * Matching strategy (same as original):
 * 1. Primary key: normalized date
 * 2. Secondary key: normalized buyer (tiebreaker for duplicate dates)
 * 3. Fallback: buyer + price when no date
 */
function findMatchingCluster(
  clusters: RecordCluster[],
  recDate: string | null,
  recBuyer: string | null,
  recPrice: number | null,
  sourceTag?: string,
): number {
  let bestIdx = -1;
  let bestScore = 0;

  for (let ci = 0; ci < clusters.length; ci++) {
    const cluster = clusters[ci];

    // Skip clusters that already contain a record from the same source
    if (sourceTag && cluster.records.some((r) => r.tag === sourceTag)) {
      continue;
    }

    const cDate = cluster.normalizedDate;
    const cBuyer = cluster.normalizedBuyer;

    if (recDate && cDate) {
      if (recDate !== cDate) continue;
      let score = 10;
      if (recBuyer && cBuyer && recBuyer === cBuyer) {
        score += 5;
      }
      if (score > bestScore) {
        bestScore = score;
        bestIdx = ci;
      }
    } else if (!recDate && recBuyer && cBuyer && recBuyer === cBuyer) {
      // Fall back to buyer + price
      const firstRecord = cluster.records[0]?.record;
      if (firstRecord) {
        const clusterPrice = normalizeCurrency(
          unwrapCoreScalar(firstRecord.price),
        );
        if (
          recPrice !== null &&
          clusterPrice !== null &&
          Math.abs(recPrice - clusterPrice) < 1
        ) {
          if (3 > bestScore) {
            bestScore = 3;
            bestIdx = ci;
          }
        }
      }
    }
  }

  return bestIdx;
}

/**
 * Multi-source deterministic chain-of-title conflict detection.
 *
 * Clusters records from all sources by (normalizedDate, normalizedBuyer),
 * then compares all CHAIN_FIELDS across tagged records within each cluster.
 *
 * If existingConflicts are provided, their tagged values are merged into
 * the result — existing cluster data is preserved and new sources are added.
 */
export function detectMultiSourceChainOfTitleConflicts(
  sources: TaggedChainSource[],
  existingConflicts: ChainOfTitleRecordComparison[] = [],
): ChainOfTitleRecordComparison[] {
  // Build clusters from existing conflicts first
  const clusters: RecordCluster[] = [];
  for (const existing of existingConflicts) {
    // Reconstruct a cluster from existing conflict record
    const dateField = existing.fields.find((f) => f.key === 'date');
    const buyerField = existing.fields.find((f) => f.key === 'buyer');
    const clusterDate = dateField
      ? normalizeDate(
          dateField.values.find((v) => v.value !== '')?.value ?? null,
        )
      : null;
    const clusterBuyer = buyerField
      ? normalizeText(
          buyerField.values.find((v) => v.value !== '')?.value ?? null,
        )
      : null;

    // Convert existing field values back to tagged records
    const tagSet = new Set<string>();
    for (const field of existing.fields) {
      for (const v of field.values) {
        if (v.value !== '') tagSet.add(v.tag);
      }
    }
    const records: TaggedRecord[] = [];
    for (const tag of tagSet) {
      const record: any = {};
      let sourceRef: ConflictReference | undefined;
      for (const field of existing.fields) {
        const v = field.values.find((val) => val.tag === tag);
        record[field.key] = v?.value ?? '';
        if (v?.reference && !sourceRef) {
          sourceRef = { ...v.reference };
        }
      }
      records.push({ tag, record, sourceReference: sourceRef });
    }

    clusters.push({
      normalizedDate: clusterDate,
      normalizedBuyer: clusterBuyer,
      records,
    });
  }

  // Add records from each source into clusters
  for (const source of sources) {
    for (const record of source.chain) {
      const recDate = normalizeDate(unwrapCoreScalar(record.date));
      const recBuyer = normalizeText(unwrapCoreScalar(record.buyer));
      const recPrice = normalizeCurrency(unwrapCoreScalar(record.price));

      const matchIdx = findMatchingCluster(
        clusters,
        recDate,
        recBuyer,
        recPrice,
        source.tag,
      );

      if (matchIdx >= 0) {
        // Check if this tag is already in the cluster (update if so)
        const cluster = clusters[matchIdx];
        const existingIdx = cluster.records.findIndex(
          (r) => r.tag === source.tag,
        );
        if (existingIdx >= 0) {
          cluster.records[existingIdx] = {
            tag: source.tag,
            record,
            sourceReference: source.sourceReference,
          };
        } else {
          cluster.records.push({
            tag: source.tag,
            record,
            sourceReference: source.sourceReference,
          });
        }
      } else {
        // New cluster
        clusters.push({
          normalizedDate: recDate,
          normalizedBuyer: recBuyer,
          records: [
            {
              tag: source.tag,
              record,
              sourceReference: source.sourceReference,
            },
          ],
        });
      }
    }
  }

  // Convert clusters to ChainOfTitleRecordComparison[]
  const results: ChainOfTitleRecordComparison[] = [];

  for (const cluster of clusters) {
    const allTags = cluster.records.map((r) => r.tag);

    const fields: ConflictEntry[] = CHAIN_FIELDS.map((field) => {
      const values: ConflictValueEntry[] = cluster.records.map((r) => {
        const raw = r.record[field];
        return {
          tag: r.tag,
          value: isEmptyValue(unwrapCoreScalar(raw))
            ? ''
            : String(unwrapCoreScalar(raw)),
          reference: resolveConflictReference(raw, r.tag, r.sourceReference),
        };
      });

      // Collect non-empty values for comparison
      const nonEmpty = values.filter((v) => v.value !== '');

      let status: ConflictStatusEnum;
      if (nonEmpty.length === 0) {
        status = ConflictStatusEnum.MATCH;
      } else if (nonEmpty.length === 1 && cluster.records.length > 1) {
        // Only one source has a value but multiple sources exist
        status = ConflictStatusEnum.CONFLICT;
      } else if (nonEmpty.length === 1 && cluster.records.length === 1) {
        status = ConflictStatusEnum.MATCH;
      } else {
        // Multiple non-empty values — check if they all match
        const matcher = getMatcherForField(`chainOfTitle.${field}`);
        let allMatch = true;
        for (let i = 1; i < nonEmpty.length; i++) {
          if (!matcher(nonEmpty[0].value, nonEmpty[i].value)) {
            allMatch = false;
            break;
          }
        }
        status = allMatch
          ? ConflictStatusEnum.MATCH
          : ConflictStatusEnum.CONFLICT;
      }

      return { key: field, values, status };
    });

    const hasAnyConflict = fields.some(
      (f) => f.status === ConflictStatusEnum.CONFLICT,
    );

    // Determine record-level status
    let recordStatus: ConflictStatusEnum;
    if (cluster.records.length === 1) {
      // Only one source has this record — it's source-only
      // Keep as MATCH if it came from existing conflicts, otherwise mark it
      recordStatus = hasAnyConflict
        ? ConflictStatusEnum.CONFLICT
        : ConflictStatusEnum.MATCH;
    } else {
      recordStatus = hasAnyConflict
        ? ConflictStatusEnum.CONFLICT
        : ConflictStatusEnum.MATCH;
    }

    results.push({ recordStatus, fields });
  }

  return results;
}

/**
 * Returns `true` if any chain-of-title record has at least one field-level
 * conflict across the given sources.
 *
 * When `true`, callers should NOT merge chain records from secondary sources
 * into the primary data — the entire chain should remain in the conflicts
 * object so the frontend can show all sources side-by-side.
 */
export function hasAnyChainConflict(
  sources: TaggedChainSource[],
  existingConflicts: ChainOfTitleRecordComparison[] = [],
): boolean {
  const comparisons = detectMultiSourceChainOfTitleConflicts(
    sources,
    existingConflicts,
  );
  return comparisons.some(
    (c) => c.recordStatus === ConflictStatusEnum.CONFLICT,
  );
}

// ─── Source-grouped chain-of-title conflict output ─────────

/**
 * Converts a TaggedChainSource's raw chain records into plain-string entry objects.
 * Tagged scalars are unwrapped; primitives are coerced to string.
 */
export function toPlainChainEntries(chain: any[]): Record<string, string>[] {
  return chain.map((record) => {
    const row: Record<string, string> = {};
    for (const key of CHAIN_FIELDS) {
      const raw = record[key];
      row[key] =
        raw === null || raw === undefined ? '' : String(unwrapCoreScalar(raw));
    }
    return row;
  });
}

/**
 * Builds the conflicts.chainOfTitle source-grouped blocks from all chain sources.
 *
 * Each source becomes one block `{ tag, reference, data }` where `data` is the
 * array of plain-string entry objects from that source.
 *
 * Only sources with at least one non-empty record are included.
 * Sources whose records are all identical to the primary (Database) source
 * are still included so the client can compare them.
 */
export function buildSourceGroupedChainConflicts(
  sources: TaggedChainSource[],
): ChainOfTitleSourceBlock[] {
  const blocks: ChainOfTitleSourceBlock[] = [];

  for (const source of sources) {
    const entries = toPlainChainEntries(source.chain);
    if (entries.length === 0) continue;

    const reference: ConflictReference = source.sourceReference
      ? { ...source.sourceReference }
      : source.tag === 'Database'
        ? { ...DATABASE_REFERENCE }
        : { chip: source.tag, link: null, mediaId: null };

    blocks.push({ tag: source.tag, reference, data: entries });
  }

  return blocks;
}

/**
 * Merges chain records from `candidates` into `primaryEntries` for fields
 * that are empty in the primary.  Returns the updated primary array.
 * Used to back-fill core.chainOfTitle from web/document sources.
 */
export function mergePrimaryChainFromSources(
  primaryEntries: Record<string, string>[],
  candidates: TaggedChainSource[],
): Record<string, string>[] {
  const result = primaryEntries.map((e) => ({ ...e }));

  for (const source of candidates) {
    const sourceEntries = toPlainChainEntries(source.chain);
    for (const candidate of sourceEntries) {
      // Match by normalised date + buyer
      const candDate = normalizeDate(candidate.date ?? null);
      const candBuyer = normalizeText(candidate.buyer ?? null);

      const existing = result.find((p) => {
        const pDate = normalizeDate(p.date ?? null);
        const pBuyer = normalizeText(p.buyer ?? null);
        return candDate && pDate
          ? pDate === candDate
          : pBuyer && candBuyer
            ? pBuyer === candBuyer
            : false;
      });

      if (existing) {
        // Fill empty fields on matched record
        for (const key of CHAIN_FIELDS) {
          if (!existing[key] && candidate[key]) {
            existing[key] = candidate[key];
          }
        }
      } else {
        // New record not in primary — add it
        result.push({ ...candidate });
      }
    }
  }

  return result;
}

/**
 * Remove a source tag from source-grouped chain conflicts.
 * Drops the block for the given tag and returns the remaining blocks.
 */
export function removeSourceFromGroupedChainConflicts(
  blocks: ChainOfTitleSourceBlock[],
  tagToRemove: string,
): ChainOfTitleSourceBlock[] {
  return blocks.filter((b) => b.tag !== tagToRemove);
}
