import { PropertyUpdatePayload } from "@/modules/property-detail";
import { ConflictingField, PropertyField, PropertyFieldSection, PropertyReference, TransactionRecord } from "@/types";
import { extractReferenceValue, hasMeaningfulChainRow } from "@/lib/helper";

type SourceKey = "core" | "web" | "document";

type BuildPayloadParams = {
  propertyDetails: unknown;
  baseData: Record<string, unknown> | undefined;
  sections: PropertyFieldSection[];
  conflicts: ConflictingField[];
  selectedComparableIds?: string[];
  includeComparables?: boolean;
  includeSwot?: boolean;
  swotData?: {
    isActive?: boolean;
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  } | null;
};

const CHAIN_CONFLICT_KEY = "chainoftitle";

const normalizeKey = (value: string) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const cloneRecord = (value: unknown) => (isRecord(value) ? { ...value } : {});

const setDeepValue = (target: Record<string, unknown>, path: string, value: unknown) => {
  if (!path) return;
  const segments = path.split(".").filter(Boolean);
  if (!segments.length) return;

  let cursor: Record<string, unknown> = target;
  for (let index = 0; index < segments.length - 1; index += 1) {
    const segment = segments[index];
    const next = cursor[segment];
    if (!isRecord(next)) {
      cursor[segment] = {};
    }
    cursor = cursor[segment] as Record<string, unknown>;
  }

  cursor[segments[segments.length - 1]] = value;
};

const getDeepValue = (target: Record<string, unknown>, path: string): unknown => {
  if (!path) return undefined;
  const segments = path.split(".").filter(Boolean);
  if (!segments.length) return undefined;

  let cursor: unknown = target;
  for (const segment of segments) {
    if (!isRecord(cursor)) return undefined;
    cursor = cursor[segment];
  }
  return cursor;
};

const toReferencePayload = (
  reference?: PropertyReference,
  options?: { forceModified?: boolean; forceCustom?: boolean },
): PropertyReference | undefined => {
  const forceModified = Boolean(options?.forceModified);
  const forceCustom = Boolean(options?.forceCustom);

  if (forceModified) {
    return { chip: "Modified", link: null, mediaId: null };
  }

  const chip = forceCustom ? "Custom" : reference?.chip;
  const link = reference?.link;
  const mediaId = reference?.mediaId;

  if (!chip && link == null && mediaId == null) return undefined;

  return {
    ...(chip ? { chip } : {}),
    ...(link !== undefined ? { link } : {}),
    ...(mediaId !== undefined ? { mediaId } : {}),
  };
};

const toFieldValuePayload = (field: PropertyField) => {
  const raw = field.value;
  const unwrapped = extractReferenceValue(raw);

  // Array fields are flattened into strings in `sections`, so rebuild arrays
  // from either the original raw value (unchanged) or from the edited string.
  const isPrimitiveArrayField = Array.isArray(field.originalRawValue);
  const parsedArrayValue = isPrimitiveArrayField
    ? (
      field.isModified
        ? String(field.value ?? "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
        : (field.originalRawValue as Array<string | number | boolean | null | undefined>)
          .map((item) => (item == null ? "" : String(item).trim()))
          .filter(Boolean)
    )
    : null;

  const value = parsedArrayValue ?? (
    Array.isArray(unwrapped)
      ? unwrapped
      : typeof unwrapped === "string"
        ? unwrapped
        : unwrapped ?? field.value
  );

  const reference = toReferencePayload(field.reference, {
    forceModified: Boolean(field.isModified),
    forceCustom: Boolean(field.isCustomField),
  });

  if (!reference) return value;
  if (Array.isArray(value)) return { data: value, reference };
  return { value, reference };
};

const unwrapSectionObject = (value: unknown): Record<string, unknown> => {
  const unwrapped = extractReferenceValue(value);
  return isRecord(unwrapped) ? { ...unwrapped } : {};
};

const unwrapSectionReference = (value: unknown): PropertyReference | undefined => {
  if (!isRecord(value)) return undefined;
  const candidate = value.reference;
  return isRecord(candidate) ? (candidate as PropertyReference) : undefined;
};

const toTableRowsPayload = (rows: PropertyFieldSection["tableData"]): Record<string, unknown>[] => {
  const sourceRows = Array.isArray(rows) ? rows : [];
  return sourceRows.map((row) => {
    const normalized = row as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(normalized).map(([key, value]) => {
        const fieldValue = extractReferenceValue(value);
        return [key, fieldValue ?? ""];
      }),
    );
  });
};

const wrapTopLevelSourceKeys = (
  bucket: Record<string, unknown>,
  sections: PropertyFieldSection[],
  source: SourceKey,
) => {
  const referencesByTopKey: Record<string, PropertyReference | undefined> = {};
  sections.forEach((section) => {
    if (section.source !== source) return;
    if (!section.sourceGroupReference) return;
    const topKey = String(section.dataPath ?? "").split(".").filter(Boolean)[0];
    if (!topKey) return;
    if (!(topKey in referencesByTopKey)) {
      referencesByTopKey[topKey] = section.sourceGroupReference;
    }
  });

  Object.keys(bucket).forEach((key) => {
    const value = bucket[key];
    if (!isRecord(value)) return;
    const reference = referencesByTopKey[key];
    if (!reference) return;
    bucket[key] = { data: value, reference };
  });
};

const applySectionsToPayload = (
  sections: PropertyFieldSection[],
  source: SourceKey,
  target: Record<string, unknown>,
) => {
  sections
    .filter((section) => section.source === source)
    .forEach((section) => {
      if (!section.dataPath) return;

      if (section.type === "grid") {
        // FIX: Don't merge with existing data - only use what's in sections
        const sectionObject = Object.fromEntries(
          (section.fields ?? []).map((field) => [field.name, toFieldValuePayload(field)]),
        );
        // Grid sections should serialize as plain objects; section-level {data, reference}
        // wrappers are reserved for table sections only.
        setDeepValue(target, section.dataPath, sectionObject);
        return;
      }

      if (section.type === "table") {
        const rows = toTableRowsPayload(section.tableData);
        const sectionReference = toReferencePayload(section.reference, {
          forceModified: Boolean(section.isModified),
        });
        setDeepValue(target, section.dataPath, sectionReference ? { data: rows, reference: sectionReference } : rows);
        return;
      }

      const sectionReference = toReferencePayload(section.reference, {
        forceModified: Boolean(section.isModified),
      });
      setDeepValue(
        target,
        section.dataPath,
        sectionReference ? { value: section.textContent ?? "", reference: sectionReference } : section.textContent ?? "",
      );
    });
};

const getCurrentConflictFieldValue = (
  sections: PropertyFieldSection[],
  conflictFieldKey: string,
): string | undefined => {
  const path = String(conflictFieldKey ?? "").split(".").filter(Boolean);
  if (path.length < 3) return undefined;

  const sectionPath = path.slice(1, path.length - 1).join(".");
  const fieldName = path[path.length - 1];
  const targetSection = sections.find(
    (section) => section.type === "grid" && section.dataPath === sectionPath,
  );
  const targetField = targetSection?.fields?.find((field) => field.name === fieldName);
  return targetField?.value;
};

const getChainSection = (sections: PropertyFieldSection[]) =>
  sections.find(
    (section) =>
      section.type === "table" &&
      (section.dataPath === "chainOfTitle" || section.name.toLowerCase().includes("chain of title")),
  );

const serializeConflicts = (conflicts: ConflictingField[], sections: PropertyFieldSection[]) => {
  const fieldConflicts = conflicts
    .filter((conflict) => normalizeKey(conflict.field) !== CHAIN_CONFLICT_KEY)
    .filter((conflict) => !conflict.isResolved)
    .map((conflict) => {
      const currentResolvedValue = getCurrentConflictFieldValue(sections, conflict.field);
      const values = (conflict.sources ?? []).map((source) => {
        const isSelectedResolved =
          Boolean(conflict.isResolved) && conflict.selected === source.source;
        const sourceValue =
          isSelectedResolved && typeof currentResolvedValue === "string"
            ? currentResolvedValue
            : source.value;

        const becameModified =
          isSelectedResolved &&
          typeof currentResolvedValue === "string" &&
          !Array.isArray(source.value) &&
          currentResolvedValue !== String(source.value ?? "");

        const reference = becameModified
          ? { ...(source.reference ?? {}), chip: "Modified", link: null }
          : source.reference;

        return {
          tag: becameModified ? "Modified" : source.tag ?? source.label ?? source.source,
          value: Array.isArray(sourceValue) ? JSON.stringify(sourceValue) : String(sourceValue ?? ""),
          ...(reference ? { reference } : {}),
        };
      });

      return {
        key: conflict.field,
        status: "conflict" as const,
        values,
      };
    });

  const chainConflict = conflicts.find((conflict) => normalizeKey(conflict.field) === CHAIN_CONFLICT_KEY);
  const chainConflictIsUnresolved = Boolean(chainConflict) && !chainConflict?.isResolved;
  const chainConflictHasMeaningfulRows = (chainConflict?.sources ?? []).some((source) => {
    if (!Array.isArray(source.value)) return false;
    return (source.value as TransactionRecord[]).some((row) => hasMeaningfulChainRow(row));
  });

  let chainOfTitle = chainConflictIsUnresolved && chainConflictHasMeaningfulRows
    ? (chainConflict?.sources ?? [])
      .filter((source) => Array.isArray(source.value))
      .map((source) => ({
        tag: source.tag ?? source.label ?? source.source,
        data: toTableRowsPayload(source.value as unknown as TransactionRecord[]),
        ...(source.reference ? { reference: source.reference } : {}),
      }))
    : [];

  const chainSection = getChainSection(sections);
  if (chainSection && chainConflictIsUnresolved && chainConflictHasMeaningfulRows) {
    const sectionRows = toTableRowsPayload(chainSection.tableData);
    const selectedSource = (chainConflict?.sources ?? []).find(
      (source) => source.source === chainConflict?.selected,
    );
    const chainSectionChip = String(chainSection.reference?.chip ?? "").trim().toLowerCase();
    const selectedTagRaw =
      chainSection.reference?.chip ??
      selectedSource?.tag ??
      selectedSource?.label ??
      "Database";
    const selectedTag = chainSectionChip === "modified" ? "Modified" : selectedTagRaw;
    const selectedReference =
      chainSectionChip === "modified"
        ? { chip: "Modified", link: null, mediaId: null }
        : (chainSection.reference ?? selectedSource?.reference);

    const chainSectionIsModified =
      chainSectionChip === "modified" || Boolean(chainSection.isModified);

    const shouldOverrideWithSectionData =
      chainSectionIsModified;

    if (shouldOverrideWithSectionData) {
      const normalizedSelectedTag = String(selectedTag ?? "").trim().toLowerCase();
      const includeReference =
        Boolean(selectedReference) && normalizedSelectedTag !== "database";
      chainOfTitle = [
        {
          tag: selectedTag,
          data: sectionRows,
          ...(includeReference ? { reference: selectedReference } : {}),
        },
      ];
    }
  }

  // Keep payload stable: if nothing unresolved, send empty arrays.
  if (fieldConflicts.length === 0 && chainOfTitle.length === 0) {
    return { fields: [], chainOfTitle: [] };
  }

  return {
    fields: fieldConflicts,
    chainOfTitle,
  };
};

export const buildPropertyPayload = ({
  propertyDetails,
  baseData,
  sections,
  conflicts,
  selectedComparableIds = [],
  includeComparables = true,
  includeSwot = true,
  swotData,
}: BuildPayloadParams): PropertyUpdatePayload => {
  const responseRoot = cloneRecord(propertyDetails);
  const responseData = cloneRecord(responseRoot.data);
  const normalizedData = Object.keys(responseData).length > 0 ? responseData : responseRoot;

  const propertyId = Number(
    responseRoot.propertyId ??
    normalizedData.propertyId ??
    responseRoot.id ??
    normalizedData.id,
  );

  // FIX: Build core/webData/documentData from scratch using only sections
  // This ensures deleted fields don't reappear in the payload
  const currentCore: Record<string, unknown> = {};
  const currentWebData: Record<string, unknown> = {};
  const currentDocumentData: Record<string, unknown> = {};

  applySectionsToPayload(sections, "core", currentCore);
  applySectionsToPayload(sections, "web", currentWebData);
  applySectionsToPayload(sections, "document", currentDocumentData);

  // Web/document top-level keys (e.g., webData.assessor, documentData.doc1) must be
  // wrapped as { data, reference } so the source-group chip survives the round-trip.
  wrapTopLevelSourceKeys(currentWebData, sections, "web");
  wrapTopLevelSourceKeys(currentDocumentData, sections, "document");

  // Build payload with only sections-derived data for core/webData/documentData
  // Preserve other metadata from baseData but don't mix in old field values
  const baseMetadata = isRecord(baseData) ? { ...baseData } : isRecord(normalizedData) ? { ...normalizedData } : {};
  
  // Remove the old data structures so we don't accidentally restore deleted fields
  delete baseMetadata.core;
  delete baseMetadata.webData;
  delete baseMetadata.documentData;

  const payloadData = {
    ...baseMetadata,
    propertyId: Number.isFinite(propertyId) ? propertyId : undefined,
    comparablePropertyIds: includeComparables
      ? selectedComparableIds
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0)
      : undefined,
    core: currentCore,
    webData: currentWebData,
    documentData: currentDocumentData,
    conflicts: serializeConflicts(conflicts, sections),
  } as Record<string, unknown>;

  if (swotData) {
    payloadData.swotData = swotData;
  }

  return {
    id: Number.isFinite(propertyId) ? propertyId : undefined,
    propertyId: Number.isFinite(propertyId) ? propertyId : undefined,
    isComparableFetched:
      typeof responseRoot.isComparableFetched === "boolean"
        ? responseRoot.isComparableFetched
        : (normalizedData.isComparableFetched as boolean | undefined),
    data: payloadData as any,
  };
};
