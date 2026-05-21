import {
  DATABASE_CHIP,
  WEB_ASSESSOR_CHIP,
  WebDataBlockDto,
} from 'src/modules/property/dtos/property-view-tagged.dto';

export { DATABASE_CHIP };

//we did this for core values because their links and mediaId are supposed to be null and chip as Database
export const DATABASE_REFERENCE = Object.freeze({
  mediaId: null,
  link: null,
  chip: DATABASE_CHIP,
});

export type TaggedScalar = {
  reference: {
    mediaId: number | null;
    link: string | null;
    chip: string | null;
  };
  value: string;
};

function isReferenceBag(ref: unknown): ref is Record<string, unknown> {
  if (ref === null || typeof ref !== 'object' || Array.isArray(ref))
    return false;
  const r = ref as Record<string, unknown>;
  return 'chip' in r || 'link' in r || 'mediaId' in r;
}

/**
 * True for `{ reference: { chip | link | mediaId … }, value }` leaf shape.
 * Used so we never recurse into `reference` and wrap `chip`/`link` as bogus tagged scalars
 * when `value` is not a string (fails {@link isTaggedScalar}) but the object is still a leaf.
 */
export function isTaggedLeafContainer(node: unknown): boolean {
  if (node === null || typeof node !== 'object' || Array.isArray(node))
    return false;
  const o = node as Record<string, unknown>;
  return 'value' in o && 'reference' in o && isReferenceBag(o.reference);
}

/** `{ reference, data: string[] }` envelope (e.g. permitted land use lists). */
function isTaggedStringListBlock(node: unknown): boolean {
  if (node === null || typeof node !== 'object' || Array.isArray(node))
    return false;
  const o = node as Record<string, unknown>;
  if (!('reference' in o) || !('data' in o)) return false;
  if (!isReferenceBag(o.reference)) return false;
  const d = o.data;
  if (!Array.isArray(d)) return false;
  return d.every((x) => typeof x === 'string');
}

export function isTaggedScalar(node: unknown): node is TaggedScalar {
  if (!isTaggedLeafContainer(node)) return false;
  const o = node as Record<string, unknown>;
  return typeof o.value === 'string';
}

export function groupHasTaggedLeaves(
  group: Record<string, unknown> | undefined,
): boolean {
  if (!group || typeof group !== 'object') return false;
  return Object.values(group).some(
    (v) => isTaggedScalar(v) || isTaggedLeafContainer(v),
  );
}

/** Coerce a tagged leaf's `value` to string in place when it is still a primitive. */
function normalizeTaggedLeafValueInPlace(node: Record<string, unknown>): void {
  const val = node.value;
  if (val === null || val === undefined) {
    node.value = '';
    return;
  }
  if (typeof val === 'string') return;
  if (typeof val === 'number' || typeof val === 'boolean') {
    node.value = String(val);
  }
}

/** Read display string from a tagged leaf or a legacy plain string. */
//this is the main method which converts our weird nested object like core.basicInfo.owner into a string for comparision
//beacause in our new version core.basicInfo.owner looks like owner:{references:{link:string},value:string}
export function unwrapCoreScalar(node: unknown): string {
  if (node === null || node === undefined) return '';
  if (isTaggedScalar(node)) return node.value;
  if (isTaggedLeafContainer(node)) {
    const val = (node as Record<string, unknown>).value;
    if (val === null || val === undefined) return '';
    if (typeof val === 'string') return val;
    if (typeof val === 'number' || typeof val === 'boolean') {
      return String(val);
    }
    return '';
  }
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  return '';
}

export function wrapTaggedScalar(
  value: unknown,
  reference: TaggedScalar['reference'] = DATABASE_REFERENCE,
): TaggedScalar {
  let str = '';
  if (value === null || value === undefined) {
    str = '';
  } else if (typeof value === 'string') {
    str = value;
  } else if (
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    typeof value === 'bigint'
  ) {
    str = String(value);
  }
  return {
    reference: { ...reference },
    value: str,
  };
}

const CORE_OBJECT_GROUPS = [
  'basicInfo',
  // 'lastTransactionDetails',
  'location',
  'lotInformation',
  'zoningInformation',
  'assessmentAndTaxInformation',
  'mortgageInformation',
  'permittedLandUses',
  'developmentControls',
] as const;

function wrapObjectGroupLeaves(
  group: Record<string, unknown> | null | undefined,
): void {
  if (!group || typeof group !== 'object') return;
  for (const key of Object.keys(group)) {
    const v = group[key];
    if (v === null || v === undefined) continue;
    if (isTaggedScalar(v)) continue;
    if (isTaggedLeafContainer(v)) {
      normalizeTaggedLeafValueInPlace(v as Record<string, unknown>);
      continue;
    }
    if (isTaggedStringListBlock(v)) {
      continue;
    }
    if (Array.isArray(v)) {
      const arr = v as unknown[];
      for (let i = 0; i < arr.length; i++) {
        const item = arr[i];
        if (item === null || item === undefined) continue;
        if (isTaggedScalar(item)) continue;
        if (isTaggedLeafContainer(item)) {
          normalizeTaggedLeafValueInPlace(item as Record<string, unknown>);
          continue;
        }
        if (
          typeof item === 'string' ||
          typeof item === 'number' ||
          typeof item === 'boolean'
        ) {
          arr[i] = wrapTaggedScalar(item);
        }
      }
      continue;
    }
    if (typeof v === 'object' && !Array.isArray(v)) {
      wrapObjectGroupLeaves(v as Record<string, unknown>);
      continue;
    }
    if (
      typeof v === 'string' ||
      typeof v === 'number' ||
      typeof v === 'boolean'
    ) {
      group[key] = wrapTaggedScalar(v);
    }
  }
}

/**
 * Extract the plain-string entries from core.chainOfTitle regardless of whether
 * it is still a legacy bare array or the new wrapped { data, reference } shape.
 */
export function getChainEntries(
  chainOfTitle: unknown,
): Record<string, string>[] {
  if (!chainOfTitle) return [];
  if (Array.isArray(chainOfTitle))
    return chainOfTitle as Record<string, string>[];
  const wrapped = chainOfTitle as { data?: unknown; reference?: unknown };
  if (Array.isArray(wrapped.data))
    return wrapped.data as Record<string, string>[];
  return [];
}

/**
 * Write the wrapped core.chainOfTitle shape onto `core`.
 * Coerces every entry field value to a plain string (strips TaggedScalar wrappers).
 */
export function setChainEntries(
  core: Record<string, unknown>,
  entries: Record<string, unknown>[],
  reference: {
    mediaId?: number | null;
    link?: string | null;
    chip?: string | null;
  },
): void {
  const data: Record<string, string>[] = entries.map((entry) => {
    const row: Record<string, string> = {};
    for (const key of Object.keys(entry)) {
      row[key] = String(unwrapCoreScalar(entry[key]));
    }
    return row;
  });
  core.chainOfTitle = {
    data,
    reference: {
      mediaId: reference.mediaId ?? null,
      link: reference.link ?? null,
      chip: reference.chip ?? null,
    },
  };
}

/**
 * Mutates `core` in place: every scalar leaf under known groups becomes
 * `{ reference: Database, value }`.  chainOfTitle entries are already plain
 * strings in the new contract — we only ensure the wrapper shape is present
 * and leave field values untouched.
 */
export function wrapCoreWithDatabaseReferences(
  core: Record<string, unknown>,
): void {
  if (!core || typeof core !== 'object') return;
  for (const g of CORE_OBJECT_GROUPS) {
    const group = core[g];
    if (group && typeof group === 'object' && !Array.isArray(group)) {
      wrapObjectGroupLeaves(group as Record<string, unknown>);
    }
  }
  // Normalise chainOfTitle to wrapped shape with DATABASE_REFERENCE if it is
  // a legacy bare array.  New code should use setChainEntries() instead.
  const chain = core.chainOfTitle;
  if (Array.isArray(chain)) {
    setChainEntries(
      core,
      chain as Record<string, unknown>[],
      DATABASE_REFERENCE,
    );
  }
}

export function buildAssessorWebDataEnvelope(
  assessorOnlyData: Record<string, unknown> | null | undefined,
  sourceUrl: string | null | undefined,
): Record<string, WebDataBlockDto> {
  const link = (sourceUrl && String(sourceUrl).trim()) || '';
  const data: Record<string, unknown> =
    assessorOnlyData &&
    typeof assessorOnlyData === 'object' &&
    !Array.isArray(assessorOnlyData)
      ? { ...assessorOnlyData }
      : {};
  const block: WebDataBlockDto = {
    reference: { link, chip: WEB_ASSESSOR_CHIP },
    data,
  };
  return { assessor: block };
}

export function extractSourceUrlFromScraperPayload(
  raw: unknown,
): string | null {
  if (raw === null || typeof raw !== 'object') return null;
  const u = (raw as Record<string, unknown>).sourceUrl;
  if (u === null || u === undefined) return null;
  if (typeof u !== 'string' && typeof u !== 'number') return null;
  const s = String(u).trim();
  return s.length > 0 ? s : null;
}
