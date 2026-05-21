import { useState, useEffect, useMemo } from "react";
import { useLocation, useParams } from "react-router-dom";
import { flushSync } from "react-dom";
import { Search } from "lucide-react";
import { ActiveTab, ApiConflict, ChainOfTitleConflictData, ChainOfTitleConflictRecord, ChainOfTitleConflictSource, ConflictingField, PropertyField, PropertyFieldSection, SWOTAnalysis, TransactionRecord } from "@/types";
import { toast } from "react-toastify";
import { ComparableTab, ConflictsTab, PropertyDetailTab, SwotTab, PropertyViewTabs, PropertyDetailLoader, PropertyDetailPageError, PropertyDetailToolbar, SaveConfirmDialog, StreetViewModal } from "@/pages/properties/components";
import { useGetPropertyDetails, useUpdatePropertyDetails, useGetComparableProperties, useGeneratePropertySWOT, useGetPropertySWOT, PropertyDetailsData } from "@/modules/property-detail";
import DocumentListing from "./components/DocumentListing";
import { CopilotPropertyProvider } from "@/components/common/copilot";
import { CopilotComposerModeProvider } from "@/components/common/copilot/CopilotComposerModeContext";
import { LeaveGuard, PropertyCopilotPopup } from "@/components/common";
import type { PropertyDetailActions } from "@/components/common/copilot/types";

import { ReportViewerModal } from "@/pages/reports/components";
import { PROPERTY_LOADING_STEPS, PROPERTY_TIPS } from "@/constants/constants";
import { GetPropertyDetailStatusEnum } from "@/constants/enums";
import { extractReference, extractReferenceValue, formatDate, hasMeaningfulChainRow, humanizeKey } from "@/lib/helper";
import { buildPropertyPayload } from "./buildPropertyPayload";
import UploadDocumentLoader from "./components/UploadDocumentLoader";
import { normalizeSwotAnalysis } from "./components/swotAnalysisTab/swotNormalize";

const READ_ONLY_PROPERTY_FIELD_NAMES = new Set([
  "parcelid", "latitude", "longitude", "city", "state", "county",
  "censusblock", "censustract", "address", "zoningdistrict",
]);

const CORE_SECTION_ORDER = [
  "basicInfo",
  "lastTransactionDetails",
  "chainOfTitle",
  "location",
  "lotInformation",
  "zoningInformation",
  "permittedLandUses",
  "developmentControls",
  "assessmentAndTaxInformation",
  "mortgageInformation",
];

const CORE_SECTION_LABELS: Record<string, string> = {
  basicInfo: "Basic Info",
  lastTransactionDetails: "Last Transaction Details",
  location: "Location",
  chainOfTitle: "Chain Of Title",
  lotInformation: "Lot Information",
  zoningInformation: "Zoning Information",
  permittedLandUses: "Permitted Land Uses",
  developmentControls: "Development Controls",
  assessmentAndTaxInformation: "Assessment & Tax Information",
  mortgageInformation: "Mortgage Information",
};

const CORE_SECTION_HINTS: Partial<Record<string, string>> = {
  permittedLandUses:
    "Showing land use rules for this property's zoning district. Uses not listed are not addressed by the current zoning code.",
  developmentControls:
    "Only controls defined by this property's zoning district are shown. Restrictions not listed do not apply under the current zoning.",
};

const isReadOnlyPropertyFieldName = (name: string) =>
  READ_ONLY_PROPERTY_FIELD_NAMES.has(name.trim().toLowerCase());

const hasGeneratedSwot = (value: SWOTAnalysis | null) =>
  Boolean(value && ["strengths", "weaknesses", "opportunities", "threats"].some((key) => ((value as any)?.[key] ?? []).length > 0));

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const isPrimitive = (value: unknown) =>
  value == null || ["string", "number", "boolean"].includes(typeof value);

const isPrimitiveArray = (value: unknown): value is Array<string | number | boolean> =>
  Array.isArray(value) && value.every((item) => item == null || ["string", "number", "boolean"].includes(typeof item));

const isObjectArray = (value: unknown): value is Record<string, unknown>[] =>
  Array.isArray(value) && value.every((item) => isRecord(item));

const toSectionId = (source: string, dataPath: string, kind: string) =>
  `${source}|${dataPath}|${kind}`;

const toFieldDisplayValue = (value: unknown) => {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    return value
      .map((item) => (item == null ? "" : String(item)))
      .filter((item) => item.length > 0)
      .join(", ");
  }
  return JSON.stringify(value);
};

const maybeFormatConflictDateValue = (fieldName: string, value: string): string => {
  const text = String(value ?? "").trim();
  if (!text) return value;

  const normalizedFieldName = String(fieldName ?? "").toLowerCase();
  const candidateLooksDateLike =
    /\bdate\b/.test(normalizedFieldName) ||
    normalizedFieldName.includes(".value");
  if (!candidateLooksDateLike) return value;

  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return value;

  return formatDate(text);
};

const normalizeConflictSourceName = (name: string) =>
  String(name ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "source";

const getReadableConflictLabel = (key: string) => {
  const normalized = String(key ?? "");
  const lastKeyPart = normalized.split(".").pop() ?? normalized;
  return humanizeKey(lastKeyPart);
};

const mapConflictField = (item: ApiConflict): ConflictingField => {
  const mappedSources = (item.values ?? []).map((entry, index) => ({
    source: normalizeConflictSourceName(entry.tag || `source_${index + 1}`),
    label: entry.tag || `Source ${index + 1}`,
    tag: entry.reference?.chip || entry.tag,
    value: entry.value,
    originalValue: entry.value,
    reference: entry.reference,
  }));

  const databaseSource = mappedSources.find((src) => src.label.toLowerCase().includes("database"));
  const webSource = mappedSources.find((src) => src.label.toLowerCase().includes("web"));
  const documentSource = mappedSources.find((src) => src.label.toLowerCase().includes("document"));

  return {
    field: item.key,
    label: getReadableConflictLabel(item.key),
    database: databaseSource?.value ?? item.dbValue ?? null,
    web: webSource?.value ?? item.webValue ?? "",
    document: documentSource?.value,
    sources: mappedSources,
    selected: mappedSources[0]?.source ?? (item.dbValue ? "database" : "web"),
    isResolved: false,
  };
};

const mapChainConflict = (
  chainConflict: ChainOfTitleConflictData | ChainOfTitleConflictSource[] | ChainOfTitleConflictRecord[] | undefined,
): ConflictingField | null => {
  if (!chainConflict) return null;

  const mapLegacyConflictRecords = (records: ChainOfTitleConflictRecord[]): ChainOfTitleConflictSource[] => {
    const databaseRows: Record<string, string>[] = [];
    const webRows: Record<string, string>[] = [];

    records.forEach((record) => {
      if (!Array.isArray(record.fields)) return;

      const dbRow: Record<string, string> = {};
      const webRow: Record<string, string> = {};

      record.fields.forEach((field) => {
        const fieldName = field.key;
        const dbCandidate = field.values?.find((entry) => String(entry.tag ?? "").toLowerCase().includes("database"))?.value;
        const webCandidate = field.values?.find((entry) => String(entry.tag ?? "").toLowerCase().includes("web"))?.value;

        dbRow[fieldName] = String(dbCandidate ?? field.dbValue ?? "");
        webRow[fieldName] = String(webCandidate ?? field.webValue ?? "");
      });

      databaseRows.push(dbRow);
      webRows.push(webRow);
    });

    return [
      { tag: "Database", data: databaseRows },
      { tag: "Web", data: webRows },
    ];
  };

  const chainSources: ChainOfTitleConflictSource[] = Array.isArray(chainConflict)
    ? (chainConflict.length && chainConflict[0] != null && typeof chainConflict[0] === "object" && "data" in chainConflict[0]
      ? (chainConflict as ChainOfTitleConflictSource[])
      : mapLegacyConflictRecords(chainConflict as ChainOfTitleConflictRecord[]))
    : chainConflict.sources ?? [
      {
        tag: chainConflict.dbTag || "Database",
        data: chainConflict.dbValue ?? [],
      },
      {
        tag: chainConflict.webTag || "Web",
        data: chainConflict.webValue ?? [],
      },
    ];

  const normalizedSources = chainSources
    .filter((entry) => Array.isArray(entry?.data))
    .map((entry, index) => ({
      source: normalizeConflictSourceName(entry.tag || `source_${index + 1}`),
      label: entry.tag || `Source ${index + 1}`,
      tag: entry.reference?.chip || entry.tag,
      value: (entry.data ?? []) as unknown as TransactionRecord[],
      originalValue: (entry.data ?? []) as unknown as TransactionRecord[],
      reference: entry.reference,
    }));

  if (!normalizedSources.length) return null;

  const databaseSource = normalizedSources.find((src) => src.label.toLowerCase().includes("database"));
  const webSource = normalizedSources.find((src) => src.label.toLowerCase().includes("web"));
  const documentSource = normalizedSources.find((src) => src.label.toLowerCase().includes("document"));

  return {
    field: "chainOfTitle",
    label: "Chain Of Title",
    database: (databaseSource?.value as TransactionRecord[] | undefined) ?? null,
    web: (webSource?.value as TransactionRecord[] | undefined) ?? ([] as TransactionRecord[]),
    document: documentSource?.value as TransactionRecord[] | undefined,
    sources: normalizedSources,
    selected: normalizedSources[0]?.source ?? "database",
    isResolved: false,
  };
};

const mapApiConflictsToUi = (rawConflicts: unknown): ConflictingField[] => {
  if (!rawConflicts || typeof rawConflicts !== "object") return [];

  const parsed = rawConflicts as {
    fields?: ApiConflict[];
    chainOfTitle?: ChainOfTitleConflictData | ChainOfTitleConflictSource[] | ChainOfTitleConflictRecord[];
  };

  const fieldConflicts = Array.isArray(parsed.fields) ? parsed.fields.map(mapConflictField) : [];
  const chainConflict = mapChainConflict(parsed.chainOfTitle);

  return chainConflict ? [...fieldConflicts, chainConflict] : fieldConflicts;
};

const objectArrayToTableRows = (rows: Record<string, unknown>[]) =>
  rows.map((row) =>
    Object.fromEntries(
      Object.entries(row).map(([key, value]) => [
        key,
        toFieldDisplayValue(extractReferenceValue(value)),
      ]),
    ),
  );

const buildSectionsFromObject = (
  source: "core" | "web" | "document",
  dataPath: string,
  displayName: string,
  objectValue: Record<string, unknown>,
): PropertyFieldSection[] => {
  const fields: PropertyField[] = [];
  const sections: PropertyFieldSection[] = [];

  Object.entries(objectValue).forEach(([key, rawValue]) => {
    const value = extractReferenceValue(rawValue);
    const reference = extractReference(rawValue);
    const nextPath = `${dataPath}.${key}`;

    if (isPrimitive(value) || isPrimitiveArray(value)) {
      const displayAsList = isPrimitiveArray(value);
      fields.push({
        name: key,
        label: humanizeKey(key),
        value: toFieldDisplayValue(value),
        originalRawValue: value,
        displayAsList,
        editable: !isReadOnlyPropertyFieldName(key),
        reference,
        originalReference: reference ? { ...reference } : undefined,
        dataPath: nextPath,
      });
      return;
    }

    if (isObjectArray(value)) {
      sections.push({
        id: toSectionId(source, nextPath, "table"),
        name: humanizeKey(key),
        type: "table",
        source,
        dataPath: nextPath,
        tableData: objectArrayToTableRows(value),
        originalTableData: objectArrayToTableRows(value),
        reference,
        dynamicTable: true,
      });
      return;
    }

    if (isRecord(value)) {
      sections.push(...buildSectionsFromObject(source, nextPath, `${displayName} - ${humanizeKey(key)}`, value));
    }
  });

  if (fields.length > 0) {
    sections.unshift({
      id: toSectionId(source, dataPath, "grid"),
      name: displayName,
      type: "grid",
      source,
      dataPath,
      fields: [...fields].sort((left, right) => left.label.localeCompare(right.label)),
      reference: extractReference(objectValue),
    });
  }

  return sections;
};

const mapDataToSections = (data: Record<string, unknown>): PropertyFieldSection[] => {
  const sections: PropertyFieldSection[] = [];
  const core = isRecord(data.core) ? data.core : {};

  const coreKeys = Array.from(new Set([...CORE_SECTION_ORDER, ...Object.keys(core)]));
  coreKeys.forEach((coreKey) => {
    const rawValue = core[coreKey];
    if (rawValue == null) return;

    const value = extractReferenceValue(rawValue);
    const reference = extractReference(rawValue);
    const sectionLabel = CORE_SECTION_LABELS[coreKey] ?? humanizeKey(coreKey);

    if (isObjectArray(value)) {
      sections.push({
        id: coreKey === "chainOfTitle" ? "core|chainOfTitle|table|chain-of-title" : toSectionId("core", coreKey, "table"),
        name: sectionLabel,
        type: "table",
        source: "core",
        dataPath: coreKey,
        tableData: objectArrayToTableRows(value),
        originalTableData: objectArrayToTableRows(value),
        reference,
        dynamicTable: coreKey !== "chainOfTitle",
      });
      return;
    }

    if (isRecord(value)) {
      sections.push(
        ...buildSectionsFromObject("core", coreKey, sectionLabel, value).map((section) => ({
          ...section,
          hint: section.dataPath === coreKey ? CORE_SECTION_HINTS[coreKey] : section.hint,
        })),
      );
      return;
    }

    if (isPrimitive(value) || isPrimitiveArray(value)) {
      sections.push({
        id: toSectionId("core", coreKey, "grid"),
        name: sectionLabel,
        type: "grid",
        source: "core",
        dataPath: coreKey,
        hint: CORE_SECTION_HINTS[coreKey],
        fields: [
          {
            name: coreKey,
            label: sectionLabel,
            value: toFieldDisplayValue(value),
            originalRawValue: value,
            displayAsList: isPrimitiveArray(value),
            editable: !isReadOnlyPropertyFieldName(coreKey),
            reference,
            originalReference: reference ? { ...reference } : undefined,
            dataPath: coreKey,
          },
        ],
      });
    }
  });

  const webData = isRecord(data.webData) ? data.webData : {};
  let hasRenderedWebSourceHeader = false;
  Object.entries(webData).forEach(([key, raw]) => {
    const value = extractReferenceValue(raw);
    if (!isRecord(value)) return;
    const sourceGroupReference = extractReference(raw);
    const webSections = buildSectionsFromObject("web", key, humanizeKey(key), value);
    sections.push(
      ...webSections.map((section, index) => ({
        ...section,
        sourceDisplayName: !hasRenderedWebSourceHeader && index === 0 ? "Excess Value from Web" : undefined,
        sourceGroupName: index === 0 ? humanizeKey(key) : undefined,
        sourceGroupReference: index === 0 ? sourceGroupReference : undefined,
      }))
    );
    if (webSections.length > 0) {
      hasRenderedWebSourceHeader = true;
    }
  });

  const documentData = isRecord(data.documentData) ? data.documentData : {};
  let hasRenderedDocumentSourceHeader = false;
  Object.entries(documentData).forEach(([key, raw]) => {
    const value = extractReferenceValue(raw);
    if (!isRecord(value)) return;
    const sourceGroupReference = extractReference(raw);
    const docSections = buildSectionsFromObject("document", key, humanizeKey(key), value);
    sections.push(
      ...docSections.map((section, index) => ({
        ...section,
        sourceDisplayName: !hasRenderedDocumentSourceHeader && index === 0 ? "Excess Value from Document" : undefined,
        sourceGroupName: index === 0 ? humanizeKey(key) : undefined,
        sourceGroupReference: index === 0 ? sourceGroupReference : undefined,
      }))
    );
    if (docSections.length > 0) {
      hasRenderedDocumentSourceHeader = true;
    }
  });

  return sections;
};

const applyFieldValueInSections = (
  sections: PropertyFieldSection[],
  targetPath: string,
  fieldName: string,
  value: string,
  sourceTag?: string,
  sourceLink?: string | null,
  isTableUpdate: boolean = false,
): PropertyFieldSection[] =>
  sections.map((section) => {
    if (section.type !== "grid") return section;

    const sameSection = section.dataPath === targetPath;
    const hasField = section.fields?.some((field) => field.name === fieldName);
    if (!sameSection && !hasField) return section;

    const nextFields = (section.fields ?? []).map((field) => {
      if (field.name !== fieldName) return field;
      return {
        ...field,
        value,
        isModified: sourceTag?.toLowerCase() === "modified",
        reference: {
          chip: sourceTag ?? "Modified",
          link: sourceTag?.toLowerCase() === "modified" ? null : sourceLink,
          mediaId: null,
        },
      };
    });

    // Add new field if it doesn't exist and we're in the right section
    let finalFields = nextFields;
    if (sameSection && !hasField) {
      const newField: PropertyField = {
        name: fieldName,
        label: humanizeKey(fieldName),
        value,
        originalRawValue: value,
        reference: {
          chip: sourceTag ?? "Modified",
          link: sourceTag?.toLowerCase() === "modified" ? null : sourceLink,
          mediaId: null,
        },
        originalReference: {
          chip: sourceTag ?? "Modified",
          link: sourceTag?.toLowerCase() === "modified" ? null : sourceLink,
          mediaId: null,
        },
        dataPath: targetPath,
      };
      finalFields = [...nextFields, newField].sort((a, b) => (a.label || "").localeCompare(b.label || ""));
    }

    return {
      ...section,
      fields: finalFields,
      isModified: isTableUpdate ? true : section.isModified,
      reference:
        sourceTag?.toLowerCase() === "modified" && isTableUpdate
          ? { chip: "Modified", link: null, mediaId: null }
          : section.reference,
    };
  });

const PropertyDetailPage = () => {
  const params = useParams();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState<ActiveTab>(location?.state?.activeTab ?? "detail");
  const [saveDialogMode, setSaveDialogMode] = useState<"save" | "report" | "swot">("save");
  const [open, setOpen] = useState<{
    reportViewer?: boolean;
    mapModal?: boolean;
    saveConfirm?: boolean;
    swotRegenerateConfirm?: boolean;
    comparablesConfirm?: boolean;
    documentsDialog?: boolean;
    uploadDocumentDialog?: boolean;
    deleteDocumentDialog?: boolean;
    customFieldDrawer?: boolean;
    swotGenerate?: boolean;
  }>({});
  const [uploadLoaderState, setUploadLoaderState] = useState<{ active: boolean; files: Array<{ name: string; size?: number }> }>({ active: false, files: [] });
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [swotGenerateSignal, setSwotGenerateSignal] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [copilotDiscardTrigger, setCopilotDiscardTrigger] = useState<{ fieldName: string | null } | null>(null);
  const [copilotDetailDeleteTrigger, setCopilotDetailDeleteTrigger] = useState<{
    requestId: number;
    type: "field" | "row" | "table";
    sectionId: string;
    fieldName?: string;
    rowIndex?: number;
  } | null>(null);
  const [copilotCustomFieldFormTrigger, setCopilotCustomFieldFormTrigger] = useState<{
    requestId: number;
    mode: "add" | "edit";
    sectionId?: string;
    fieldName: string;
    fieldValue?: string;
  } | null>(null);
  const [copilotSwotDeleteTrigger, setCopilotSwotDeleteTrigger] = useState<{
    requestId: number;
    section: keyof SWOTAnalysis;
    itemId: string;
  } | null>(null);
  const [mapModalState, setMapModalState] = useState<{
    address: string;
    coordinates?: { lat: number; lng: number };
    viewMode?: "satellite" | "streetview";
  }>({ address: "" });
  const [resetSignal, setResetSignal] = useState(0);

  const {
    data: propertyDetails,
    isPending: isPropertyLoading,
    isError,
    refetch: refetchPropertyDetails,
    isFetching: isRefetchingPropertyDetails,
  } = useGetPropertyDetails({ propertyId: Number(params.id), realestatePropertyId: location?.state?.realestatePropertyId });

  const isPropertyDetailFetchingFromSources = useMemo(() => {
    const raw = propertyDetails as unknown as Record<string, unknown> | undefined;
    const detail = (raw?.data as Record<string, unknown> | undefined) ?? raw;
    return (
      detail?.assessorStatus === GetPropertyDetailStatusEnum.fetching ||
      detail?.webSearchStatus === GetPropertyDetailStatusEnum.fetching
    );
  }, [propertyDetails]);

  const { mutate: updatePropertyDetails, isPending: isUpdatingProperty } = useUpdatePropertyDetails();
  const { data: existingSwotResponse } = useGetPropertySWOT(propertyDetails?.propertyId);
  const existingSwotAnalysis: SWOTAnalysis | null = useMemo(
    () => normalizeSwotAnalysis(existingSwotResponse),
    [existingSwotResponse],
  );
  const [swotAnalysisState, setSwotAnalysisState] = useState<SWOTAnalysis | null>(existingSwotAnalysis);

  const [propertyData, setPropertyData] = useState<Record<string, unknown> | undefined>((propertyDetails as unknown as { data?: Record<string, unknown> })?.data ?? (propertyDetails as unknown as Record<string, unknown>));
  const [sections, setSections] = useState<PropertyFieldSection[]>([]);
  const [conflicts, setConflicts] = useState<ConflictingField[]>([]);
  const unresolvedConflictsCount = useMemo(
    () => {
      const all = conflicts ?? [];
      const unresolved = all.filter((conflict) => !conflict.isResolved);

      const normalizeConflictKey = (value: unknown) =>
        String(value ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "");

      const nonChain = unresolved.filter(
        (conflict) => normalizeConflictKey(conflict.field) !== "chainoftitle",
      );

      const chain = unresolved.find(
        (conflict) => normalizeConflictKey(conflict.field) === "chainoftitle",
      );

      const chainCounts =
        Boolean(chain) &&
        (chain?.sources ?? []).some(
          (src) =>
            Array.isArray(src.value) &&
            (src.value as any[]).some((row) => hasMeaningfulChainRow(row as any)),
        );

      return nonChain.length + (chainCounts ? 1 : 0);
    },
    [conflicts],
  );

  const [comparableDateFilters, setComparableDateFilters] = useState<{ startDate?: string; endDate?: string }>({});
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All Types");
  const [comparableSearch, setComparableSearch] = useState(false);
  const [selectedComparables, setSelectedComparables] = useState<string[]>([]);

  useEffect(() => {
    if (!hasUnsavedChanges) {
      setSwotAnalysisState(existingSwotAnalysis);
    }
  }, [existingSwotAnalysis, hasUnsavedChanges]);

  const handleSelectComparable = (id: string) => {
    setSelectedComparables((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };

  const handleSetComparable = (id: string, selected: boolean) => {
    setSelectedComparables((prev) => selected ? [...new Set([...prev, id])] : prev.filter((x) => x !== id));
  };

  useEffect(() => {
    const root = propertyDetails as unknown as Record<string, unknown> | undefined;
    if (!root) return;
    const normalizedData = (root.data as Record<string, unknown>) ?? root;

    setPropertyData(normalizedData);
    setSections(mapDataToSections(normalizedData));
    setConflicts(mapApiConflictsToUi(normalizedData?.conflicts));
    setHasUnsavedChanges(false);
    setResetSignal((prev) => prev + 1);

    if (root.isComparableFetched) {
      setComparableSearch(true);
    }
  }, [propertyDetails]);

  const {
    data: comparablePropertiesResponse,
    isLoading: isComparablesLoading,
    isRefetching: isRefetchingComparableProperties,
  } = useGetComparableProperties(
    {
      propertyId: propertyDetails?.propertyId,
      search,
      ...(typeFilter && typeFilter !== "All Types" ? { comparablePropertyType: typeFilter } : {}),
      comparableSaleDateFrom: comparableDateFilters.startDate,
      comparableSaleDateTo: comparableDateFilters.endDate,
    },
    Boolean(propertyDetails?.propertyId) && comparableSearch,
  );

  const mapMainProperty = () => {
    const getSectionValue = (path: string, field: string) => {
      const section = sections.find((item) => item.dataPath === path && item.type === "grid");
      return section?.fields?.find((item) => item.name === field)?.value;
    };

    return {
      type: getSectionValue("basicInfo", "propertyType"),
      buildingArea: getSectionValue("basicInfo", "buildingArea"),
      siteSize: getSectionValue("lotInformation", "lotSquareFeet"),
      salePrice: getSectionValue("lastTransactionDetails", "price"),
      saleDate: getSectionValue("lastTransactionDetails", "date"),
      pricePerSf: getSectionValue("lastTransactionDetails", "pricePerSF"),
      zoning: getSectionValue("zoningInformation", "zoningDistrict"),
      yearBuilt: getSectionValue("basicInfo", "yearBuilt"),
      latitude: getSectionValue("basicInfo", "latitude"),
      longitude: getSectionValue("basicInfo", "longitude"),
    };
  };

  const handleRegeneratePropertyDetails = async () => {
    try {
      const result = await refetchPropertyDetails();
      if (result.error) {
        console.error("Error while regenerating property details:", result.error);
      } else {
        const root = result.data as unknown as Record<string, unknown> | undefined;
        const normalizedData = root ? ((root.data as Record<string, unknown>) ?? root) : undefined;
        if (normalizedData) {
          setPropertyData(normalizedData);
          setSections(mapDataToSections(normalizedData));
          setConflicts(mapApiConflictsToUi(normalizedData?.conflicts));
          setHasUnsavedChanges(false);
          setSearchQuery("");
          setSelectedComparables([]);
          setComparableSearch(Boolean(root?.isComparableFetched));
          setResetSignal((prev) => prev + 1);
        }
        toast.success("Property details regenerated successfully.");
      }
    } catch {
      console.error("Error while regenerating property details.");
    } finally {
      setOpen({});
    }
  };

  const handleSectionAction = (action: {
    type: string;
    sectionId?: string;
    fieldName?: string;
    value?: string;
    field?: PropertyField;
    text?: string;
    row?: TransactionRecord;
    index?: number;
  }) => {
    setSections((prev) => {
      if (action.type === "addField" && action.sectionId && action.field) {
        const sectionExists = prev.some((section) => section.id === action.sectionId);
        if (!sectionExists) return prev;
      }

      return prev
        .map((section) => {
          if (action.sectionId && section.id !== action.sectionId) return section;

          if (action.type === "editField" && action.fieldName) {
            const nextFields = (section.fields ?? []).map((field) => {
              if (field.name !== action.fieldName) return field;
              const newValue = action.value ?? "";
              const isReverted = newValue === String(field.originalRawValue ?? "");
              return {
                ...field,
                value: newValue,
                isModified: !isReverted,
                reference: isReverted
                  ? (field.originalReference ?? null)
                  : { chip: "Modified", link: null, mediaId: null },
              };
            });
            return { ...section, fields: nextFields, isModified: true };
          }

          if (action.type === "deleteField" && action.fieldName) {
            return {
              ...section,
              fields: (section.fields ?? []).filter((field) => field.name !== action.fieldName),
              isModified: true,
            };
          }

          if (action.type === "addField" && action.field) {
            const nextFields = [...(section.fields ?? []), action.field].sort((left, right) =>
              (left.label || left.name || "").localeCompare(right.label || right.name || ""),
            );
            return {
              ...section,
              fields: nextFields,
              isModified: true,
            };
          }

          if (action.type === "editText") {
            return {
              ...section,
              textContent: action.text ?? "",
              isModified: true,
            };
          }

          if (action.type === "addTableRow" && action.row) {
            return {
              ...section,
              tableData: [...((section.tableData ?? []) as TransactionRecord[]), action.row],
              isModified: true,
              reference: { chip: "Modified", link: null, mediaId: null },
            };
          }

          if (action.type === "editTableRow" && action.row && typeof action.index === "number") {
            return {
              ...section,
              tableData: ((section.tableData ?? []) as TransactionRecord[]).map((row, index) =>
                index === action.index ? action.row! : row,
              ),
              isModified: true,
              reference: { chip: "Modified", link: null, mediaId: null },
            };
          }

          if (action.type === "deleteTableRow" && typeof action.index === "number") {
            return {
              ...section,
              tableData: ((section.tableData ?? []) as TransactionRecord[]).filter((_row, index) => index !== action.index),
              isModified: true,
              reference: { chip: "Modified", link: null, mediaId: null },
            };
          }

          if (action.type === "deleteSection") {
            return null as any;
          }

          return section;
        })
        .filter(Boolean) as PropertyFieldSection[];
    });

    setHasUnsavedChanges(true);
  };

  const handleSaveChanges = () => {
    setSaveDialogMode("save");
    setOpen({ saveConfirm: true });
  };

  const handleConfirmSave = (options: {
    includeSwot: boolean;
    includeComparables: boolean;
    generateReport: boolean;
    persistProperty: boolean;
  }) => {

    const isSwotMode = saveDialogMode === "swot";

    if (!options.persistProperty) {
      if (options.generateReport) {
        if (isSwotMode) {
          setOpen({ saveConfirm: false });
          setSwotGenerateSignal((prev) => prev + 1);
        } else {
          setOpen({ reportViewer: true });
        }
      }
      return;
    }

    const payload = buildPropertyPayload({
      propertyDetails,
      baseData: propertyData,
      sections,
      conflicts,
      selectedComparableIds: selectedComparables,
      includeComparables: options.includeComparables,
      includeSwot: options.includeSwot,
      swotData: swotAnalysisState
        ? {
          isActive: options.includeSwot,
          strengths: swotAnalysisState.strengths.map((item) => item.text),
          weaknesses: swotAnalysisState.weaknesses.map((item) => item.text),
          opportunities: swotAnalysisState.opportunities.map((item) => item.text),
          threats: swotAnalysisState.threats.map((item) => item.text),
        }
        : null,
    });

    updatePropertyDetails(payload, {
      onSuccess: () => {
        setHasUnsavedChanges(false);
        toast.success("Property changes saved successfully!");
        setOpen({});
        if (options.generateReport) {
          if (isSwotMode) {
            setSwotGenerateSignal((prev) => prev + 1);
          } else {
            setOpen({ reportViewer: true });
          }
        }
      },
    });
  };

  const handleOpenCurrentPropertyOnMap = () => {
    const mainProperty = mapMainProperty();
    const address =
      sections
        .find((section) => section.dataPath === "location" && section.type === "grid")
        ?.fields?.find((field) => field.name === "address")?.value ?? "";
    setMapModalState({
      address: String(address),
      coordinates: {
        lat: Number(mainProperty?.latitude),
        lng: Number(mainProperty?.longitude),
      },
      viewMode: "satellite",
    });
    setOpen({ mapModal: true });
  };

  type ConflictResolutionPlan = {
    fieldName: string;
    source: string;
    resolvedValue?: string | TransactionRecord[];
    sourceReferenceLink: string | null;
    sourceReferenceMediaId: number | null;
    sourceTagLabel: string;
    resolvedFieldChip: string;
    resolvedFieldLink: string | null;
  };

  const buildConflictResolutionPlan = (
    fieldName: string,
    source: string,
    editedValue?: string | TransactionRecord[],
  ): ConflictResolutionPlan | null => {
    const selectedConflict = conflicts.find((conflict) => conflict.field === fieldName);
    const selectedSourceEntry = selectedConflict?.sources?.find((entry) => entry.source === source);
    if (!selectedSourceEntry && editedValue === undefined) {
      return null;
    }

    const resolvedValue = editedValue ?? selectedSourceEntry?.value;
    const sourceReferenceLink = selectedSourceEntry?.reference?.link ?? null;
    const sourceReferenceMediaId = selectedSourceEntry?.reference?.mediaId ?? null;
    const sourceTagLabel =
      selectedSourceEntry?.reference?.chip ??
      selectedSourceEntry?.tag ??
      selectedSourceEntry?.label ??
      "Source";
    const selectedSourceStringValue =
      typeof selectedSourceEntry?.value === "string" ? selectedSourceEntry.value : undefined;
    const editedStringValue = typeof editedValue === "string"
      ? maybeFormatConflictDateValue(fieldName, editedValue)
      : undefined;
    const isExplicitEdit =
      editedStringValue !== undefined && editedStringValue !== String(selectedSourceStringValue ?? "");
    const wasAlreadyModified = selectedSourceEntry?.tag?.toLowerCase() === "modified";
    const resolvedFieldChip = isExplicitEdit || wasAlreadyModified ? "Modified" : sourceTagLabel;
    const resolvedFieldLink = resolvedFieldChip.toLowerCase() === "modified" ? null : sourceReferenceLink;

    return {
      fieldName,
      source,
      resolvedValue,
      sourceReferenceLink,
      sourceReferenceMediaId,
      sourceTagLabel,
      resolvedFieldChip,
      resolvedFieldLink,
    };
  };

  const applyConflictResolutionPlans = (plans: ConflictResolutionPlan[]) => {
    if (plans.length === 0) return;

    const planByField = new Map(plans.map((plan) => [plan.fieldName, plan]));

    setConflicts((prev) =>
      prev.map((conflict) => {
        const plan = planByField.get(conflict.field);
        if (!plan) return conflict;

        const nextSources = conflict.sources?.map((entry) => {
          if (entry.source !== plan.source) return entry;
          if (plan.resolvedValue === undefined) return entry;

          if (Array.isArray(plan.resolvedValue)) {
            return {
              ...entry,
              value: plan.resolvedValue,
            };
          }

          return {
            ...entry,
            value: maybeFormatConflictDateValue(conflict.field, plan.resolvedValue),
            tag: plan.resolvedFieldChip,
            reference:
              plan.resolvedFieldChip.toLowerCase() === "modified"
                ? { ...(entry.reference ?? {}), chip: "Modified", link: null }
                : {
                  ...(entry.reference ?? {}),
                  chip: plan.sourceTagLabel,
                  link: entry.reference?.link ?? plan.sourceReferenceLink,
                  mediaId: entry.reference?.mediaId ?? plan.sourceReferenceMediaId,
                },
          };
        });

        return {
          ...conflict,
          selected: plan.source,
          sources: nextSources,
          isResolved: true,
        };
      }),
    );

    setSections((prev) => {
      let nextSections = prev;

      for (const plan of plans) {
        if (plan.fieldName.toLowerCase().includes("chainoftitle") && Array.isArray(plan.resolvedValue)) {
          const resolvedRows = plan.resolvedValue as TransactionRecord[];
          nextSections = nextSections.map((section) => {
            if (!section.name.toLowerCase().includes("chain of title")) return section;

            const selectedConflict = conflicts.find((conflict) => conflict.field === plan.fieldName);
            const selectedSourceEntry = selectedConflict?.sources?.find((entry) => entry.source === plan.source);
            const selectedBaselineRows = Array.isArray(selectedSourceEntry?.originalValue)
              ? selectedSourceEntry.originalValue
              : (Array.isArray(selectedSourceEntry?.value) ? selectedSourceEntry.value : []);
            const hasRowDiffs = JSON.stringify(resolvedRows) !== JSON.stringify(selectedBaselineRows);
            const isDatabaseSource = String(plan.sourceTagLabel ?? "").trim().toLowerCase().includes("database");

            return {
              ...section,
              tableData: resolvedRows,
              isModified: hasRowDiffs,
              reference: hasRowDiffs
                ? { chip: "Modified", link: null, mediaId: null }
                : isDatabaseSource
                  ? undefined
                  : {
                    chip: plan.sourceTagLabel,
                    link: plan.sourceReferenceLink,
                    mediaId: plan.sourceReferenceMediaId,
                  },
            };
          });
          continue;
        }

        if (plan.resolvedValue === undefined || typeof plan.resolvedValue !== "string") {
          continue;
        }

        const normalizedResolvedValue = maybeFormatConflictDateValue(plan.fieldName, plan.resolvedValue);
        const conflictTarget = plan.fieldName.split(".");
        if (conflictTarget.length < 3) {
          continue;
        }

        const sourcePrefix = conflictTarget[0];
        const sectionPath = conflictTarget.slice(1, conflictTarget.length - 1).join(".");
        const targetField = conflictTarget[conflictTarget.length - 1];

        const result = applyFieldValueInSections(
          nextSections,
          sectionPath,
          targetField,
          normalizedResolvedValue,
          plan.resolvedFieldChip,
          plan.resolvedFieldLink,
          false,
        );

        if (result.some((section) => section.dataPath === sectionPath)) {
          nextSections = result;
          continue;
        }

        if (sourcePrefix === "web" || sourcePrefix === "document") {
          nextSections = result.map((section) => {
            if (section.dataPath !== sectionPath) return section;
            if (!section.fields) return section;
            const newField: PropertyField = {
              name: targetField,
              label: humanizeKey(targetField),
              value: normalizedResolvedValue,
              originalRawValue: normalizedResolvedValue,
              reference: {
                chip: plan.resolvedFieldChip,
                link: plan.resolvedFieldLink,
                mediaId: plan.sourceReferenceMediaId,
              },
              originalReference: {
                chip: plan.resolvedFieldChip,
                link: plan.resolvedFieldLink,
                mediaId: plan.sourceReferenceMediaId,
              },
              dataPath: plan.fieldName,
            };
            const fieldExists = section.fields.some((field) => field.name === targetField);
            const nextFields = fieldExists
              ? section.fields.map((field) => (field.name === targetField ? newField : field))
              : [...section.fields, newField].sort((a, b) => (a.label || "").localeCompare(b.label || ""));
            return { ...section, fields: nextFields };
          });
        } else {
          nextSections = result;
        }
      }

      return nextSections;
    });

    setHasUnsavedChanges(true);
  };

  const handleSelectConflictValue = (
    fieldName: string,
    source: string,
    editedValue?: string | TransactionRecord[],
  ) => {
    const plan = buildConflictResolutionPlan(fieldName, source, editedValue);
    if (!plan) return;
    applyConflictResolutionPlans([plan]);
  };

  const handleConflictValueChange = (
    fieldName: string,
    source: string,
    value?: string | TransactionRecord[],
  ) => {
    if (value === undefined) return;

    setConflicts((prev) =>
      prev.map((conflict) => {
        if (conflict.field !== fieldName) return conflict;
        const nextSources = conflict.sources?.map((entry) => {
          if (entry.source !== source) return entry;
          return {
            ...entry,
            value,
            originalValue: entry.originalValue,
            tag: Array.isArray(value) ? entry.tag : "Modified",
            reference: Array.isArray(value)
              ? entry.reference
              : { ...(entry.reference ?? {}), chip: "Modified", link: null },
          };
        });

        return {
          ...conflict,
          sources: nextSources,
        };
      }),
    );

    setHasUnsavedChanges(true);
  };

  const handleDiscardConflictValue = (fieldName: string) => {
    setConflicts((prev) =>
      prev.map((conflict) =>
        conflict.field === fieldName
          ? {
            ...conflict,
            isResolved: true,
          }
          : conflict,
      ),
    );
    setHasUnsavedChanges(true);
  };

  const handleDiscardAllConflictValues = () => {
    setConflicts((prev) =>
      prev.map((conflict) => ({
        ...conflict,
        isResolved: true,
      })),
    );
    setHasUnsavedChanges(true);
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "detail":
        return (
          <PropertyDetailTab
            key={`detail-${resetSignal}`}
            sections={sections}
            handleSectionAction={handleSectionAction}
            customFieldDrawerOpen={open.customFieldDrawer}
            onCustomFieldDrawerOpenChange={(value) => setOpen({ customFieldDrawer: value })}
            searchQuery={searchQuery}
            conflicts={conflicts}
            externalDeleteTrigger={copilotDetailDeleteTrigger}
            onExternalDeleteTriggerHandled={() => setCopilotDetailDeleteTrigger(null)}
            externalCustomFieldFormTrigger={copilotCustomFieldFormTrigger}
            onExternalCustomFieldFormTriggerHandled={() => setCopilotCustomFieldFormTrigger(null)}
          />
        );
      case "conflicts":
        return (
          <ConflictsTab
            key={`conflicts-${resetSignal}`}
            conflicts={conflicts}
            onSelectValue={handleSelectConflictValue}
            onConflictValueChange={handleConflictValueChange}
            onDiscardValue={handleDiscardConflictValue}
            onDiscardAllValues={handleDiscardAllConflictValues}
            externalDiscardTrigger={copilotDiscardTrigger}
            onExternalDiscardTriggerHandled={() => setCopilotDiscardTrigger(null)}
          />
        );
      case "comparable":
        return (
          <ComparableTab
            isComparablesLoading={isComparablesLoading || isRefetchingComparableProperties}
            comparables={comparablePropertiesResponse ?? []}
            onSelectComparable={handleSelectComparable}
            selectedComparables={selectedComparables}
            comparableStartDate={comparableDateFilters.startDate}
            comparableEndDate={comparableDateFilters.endDate}
            onComparableDateChange={setComparableDateFilters}
            subjectProperty={propertyData as any}
            onSetComparable={handleSetComparable}
            search={search}
            setSearch={setSearch}
            typeFilter={typeFilter}
            setTypeFilter={setTypeFilter}
            comparableSearch={comparableSearch}
            onFindComparables={() => setComparableSearch(true)}
            isSearchingComparable={isComparablesLoading || isRefetchingComparableProperties}
          />
        );
      case "swot":
        return (
          <SwotTab
            propertyId={propertyDetails?.propertyId}
            isDataStale={false}
            externalSwotData={swotAnalysisState}
            onExternalSwotDataChange={setSwotAnalysisState}
            externalDeleteTrigger={copilotSwotDeleteTrigger}
            onExternalDeleteTriggerHandled={() => setCopilotSwotDeleteTrigger(null)}
            hasUnsavedChanges={hasUnsavedChanges}
            onRequestGenerate={() => { setSaveDialogMode("swot"); setOpen({ saveConfirm: true }); }}
            generateSignal={swotGenerateSignal}
            onGenerateComplete={() => setOpen({ swotGenerate: false })}
            onUnsavedChangesCleared={() => setHasUnsavedChanges(false)}
          />
        );
      default:
        return null;
    }
  };

  if (isPropertyLoading || isPropertyDetailFetchingFromSources) return <PropertyDetailLoader mode="property_detail" LOADING_STEPS={PROPERTY_LOADING_STEPS} TIPS={PROPERTY_TIPS} />;
  if (isError) return <PropertyDetailPageError refetchPropertyDetails={refetchPropertyDetails} />;
  if (uploadLoaderState.active) return <UploadDocumentLoader files={uploadLoaderState.files} onComplete={undefined} />;

  const propertyAddress =
    sections
      .find((section) => section.dataPath === "location" && section.type === "grid")
      ?.fields?.find((field) => field.name === "address")?.value ?? "Property Details";

  const findSectionById = (sectionId: string) =>
    sections.find((section) => section.id === sectionId || section.dataPath === sectionId);

  const normalizeLookup = (value: string) =>
    String(value ?? "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "");

  const getSectionLookupCandidates = (section: PropertyFieldSection) => {
    const rawCandidates = [
      section.id,
      section.dataPath,
      section.name,
      section.sourceDisplayName,
      section.sourceGroupName,
      [section.sourceDisplayName, section.sourceGroupName].filter(Boolean).join(" "),
      [section.sourceDisplayName, section.name].filter(Boolean).join(" "),
      [section.sourceGroupName, section.name].filter(Boolean).join(" "),
      [section.source, section.name].filter(Boolean).join(" "),
      [section.source, section.sourceGroupName].filter(Boolean).join(" "),
    ];

    return Array.from(
      new Set(rawCandidates.filter(Boolean).map((entry) => String(entry))),
    );
  };

  const findSectionForCopilot = (sectionId: string) => {
    const direct = findSectionById(sectionId);
    if (direct) return direct;

    const wanted = normalizeLookup(sectionId);
    return sections.find((section) =>
      getSectionLookupCandidates(section)
        .map((entry) => normalizeLookup(entry))
        .includes(wanted),
    );
  };

  const resolveFieldNameForSection = (section: PropertyFieldSection, requested: string) => {
    const direct = (section.fields ?? []).find((field) => field.name === requested);
    if (direct) return direct.name;

    const wanted = normalizeLookup(requested);
    const byNormalizedName = (section.fields ?? []).find(
      (field) => normalizeLookup(field.name) === wanted,
    );
    if (byNormalizedName) return byNormalizedName.name;

    const byNormalizedLabel = (section.fields ?? []).find(
      (field) => normalizeLookup(field.label ?? "") === wanted,
    );
    if (byNormalizedLabel) return byNormalizedLabel.name;

    return requested;
  };

  const findSectionContainingFieldForCopilot = (fieldName: string) => {
    const wanted = normalizeLookup(fieldName);
    return sections.find((section) =>
      (section.fields ?? []).some(
        (field) =>
          normalizeLookup(field.name) === wanted ||
          normalizeLookup(field.label ?? "") === wanted,
      ),
    );
  };

  const findCustomFieldForCopilot = (fieldName: string, sectionId?: string) => {
    const wanted = normalizeLookup(fieldName);
    const candidateSections = sectionId
      ? sections.filter((section) => section.id === sectionId || section.dataPath === sectionId)
      : sections;

    for (const section of candidateSections) {
      const field = (section.fields ?? []).find((entry) => {
        if (!entry.isCustomField) return false;
        return (
          normalizeLookup(entry.name) === wanted ||
          normalizeLookup(entry.label ?? "") === wanted
        );
      });
      if (field) {
        return { section, field };
      }
    }

    return null;
  };

  const resolveConflictSource = (fieldName: string) => {
    const normalize = (value: string) => normalizeLookup(value);
    const conflict = conflicts.find((entry) => normalize(entry.field) === normalize(fieldName));
    return conflict?.selected ?? conflict?.sources?.[0]?.source ?? "database";
  };

  const resolveConflictFieldName = (fieldName: string) => {
    const direct = conflicts.find((entry) => entry.field === fieldName);
    if (direct) return direct.field;

    const wanted = normalizeLookup(fieldName);
    const byNormalizedField = conflicts.find((entry) => normalizeLookup(entry.field) === wanted);
    if (byNormalizedField) return byNormalizedField.field;

    const byLabel = conflicts.find((entry) => normalizeLookup(entry.label ?? "") === wanted);
    if (byLabel) return byLabel.field;

    return null;
  };

  const resolveConflictTarget = (fieldName: string) => {
    const resolvedFieldName = resolveConflictFieldName(fieldName);
    if (!resolvedFieldName) {
      return {
        exists: false,
        isResolved: false,
        error: `No unresolved conflict named "${fieldName}" exists for this property.`,
      };
    }

    const targetConflict = conflicts.find((entry) => entry.field === resolvedFieldName);
    if (!targetConflict) {
      return {
        exists: false,
        isResolved: false,
        error: `No unresolved conflict named "${fieldName}" exists for this property.`,
      };
    }

    if (targetConflict.isResolved) {
      return {
        exists: true,
        isResolved: true,
        resolvedFieldName,
        error: `Conflict "${targetConflict.label ?? resolvedFieldName}" is already resolved.`,
      };
    }

    return {
      exists: true,
      isResolved: false,
      resolvedFieldName,
    };
  };

  const createEmptyTableRow = (section: PropertyFieldSection): TransactionRecord => {
    const fallbackKeys = [
      "date",
      "transactionType",
      "price",
      "pricePerSF",
      "seller",
      "buyer",
      "instrument",
      "source",
      "purchaseMethod",
    ];

    const firstRow = ((section.tableData ?? [])[0] ?? {}) as Record<string, unknown>;
    const keys = Object.keys(firstRow).length > 0 ? Object.keys(firstRow) : fallbackKeys;
    return Object.fromEntries(keys.map((key) => [key, ""])) as unknown as TransactionRecord;
  };

  const STUB_PROPERTY_COPILOT_ACTIONS: PropertyDetailActions = {
    onSetActiveTab: (tab: ActiveTab) => {
      flushSync(() => {
        setActiveTab(tab);
      });
      setSearchQuery("");
    },
    onPreviewDetailFieldAction: () => {
      setActiveTab("detail");
    },
    onOpenGenerateSWOTDialog: () => { setSaveDialogMode("swot"); setOpen({ saveConfirm: true }); },
    onOpenCustomFieldDrawer: () => setOpen({ customFieldDrawer: true }),
    onOpenRegenerateSWOTDialog: () => { setSaveDialogMode("swot"); setOpen({ saveConfirm: true }); },
    resolveFieldTarget: (sectionId: string, fieldName: string) => {
      const targetSection = sectionId
        ? findSectionForCopilot(sectionId)
        : findSectionContainingFieldForCopilot(fieldName);
      if (!targetSection) {
        return {
          exists: false,
          readOnly: false,
          error: sectionId
            ? `No section named "${sectionId}" exists in this property.`
            : `No field named "${fieldName}" exists in this property.`,
        };
      }

      const resolvedFieldName = resolveFieldNameForSection(targetSection, fieldName);
      const targetField = (targetSection.fields ?? []).find((field) => field.name === resolvedFieldName);
      if (!targetField) {
        return {
          exists: false,
          readOnly: false,
          error: `No field named "${fieldName}" exists in section "${targetSection.name}".`,
        };
      }

      return {
        exists: true,
        readOnly: isReadOnlyPropertyFieldName(resolvedFieldName),
      };
    },
    resolveConflictTarget,
    onEditField: (sectionId: string, fieldName: string, newValue: string) => {
      const targetSection = sectionId
        ? findSectionForCopilot(sectionId)
        : findSectionContainingFieldForCopilot(fieldName);
      if (!targetSection) {
        toast.error(sectionId
          ? `No section named "${sectionId}" exists in this property.`
          : `No field named "${fieldName}" exists in this property.`);
        return;
      }

      const resolvedFieldName = resolveFieldNameForSection(targetSection, fieldName);
      const targetField = (targetSection.fields ?? []).find((field) => field.name === resolvedFieldName);
      if (!targetField) {
        toast.error(`No field named "${fieldName}" exists in section "${targetSection.name}".`);
        return;
      }
      if (isReadOnlyPropertyFieldName(resolvedFieldName)) {
        toast.error(`"${targetField.label ?? resolvedFieldName}" is read-only and cannot be edited.`);
        return;
      }

      handleSectionAction({
        type: "editField",
        sectionId: targetSection.id,
        fieldName: resolvedFieldName,
        value: newValue,
      });
    },
    onDeleteField: (sectionId: string, fieldName: string) => {
      const targetSection = sectionId
        ? findSectionForCopilot(sectionId)
        : findSectionContainingFieldForCopilot(fieldName);
      if (!targetSection) {
        toast.error(sectionId
          ? `No section named "${sectionId}" exists in this property.`
          : `No field named "${fieldName}" exists in this property.`);
        return;
      }

      const resolvedFieldName = resolveFieldNameForSection(targetSection, fieldName);
      const targetField = (targetSection.fields ?? []).find((field) => field.name === resolvedFieldName);
      if (!targetField) {
        toast.error(`No field named "${fieldName}" exists in section "${targetSection.name}".`);
        return;
      }
      if (isReadOnlyPropertyFieldName(resolvedFieldName)) {
        toast.error(`"${targetField.label ?? resolvedFieldName}" is read-only and cannot be deleted.`);
        return;
      }

      handleSectionAction({
        type: "deleteField",
        sectionId: targetSection.id,
        fieldName: resolvedFieldName,
      });
    },
    onRequestDeleteField: (sectionId: string, fieldName: string) => {
      const targetSection = findSectionForCopilot(sectionId);
      if (!targetSection) {
        toast.error(`No section named "${sectionId}" exists in this property.`);
        return;
      }

      setCopilotDetailDeleteTrigger({
        requestId: Date.now(),
        type: "field",
        sectionId: targetSection.id,
        fieldName,
      });
    },
    onEditRow: (sectionId: string, rowIndex: number, columnId: string, newValue: string) => {
      const targetSection = findSectionForCopilot(sectionId);
      if (!targetSection) {
        toast.error(`No section named "${sectionId}" exists in this property.`);
        return;
      }

      const tableRows = (targetSection.tableData ?? []) as Array<Record<string, unknown>>;
      if (rowIndex < 0 || rowIndex >= tableRows.length) {
        toast.error(`Row index ${rowIndex} does not exist for "${targetSection.name}".`);
        return;
      }

      const rowKeys = Object.keys(tableRows[rowIndex] ?? {});
      const wantedColumn = normalizeLookup(columnId);
      const resolvedColumnId =
        rowKeys.find((key) => normalizeLookup(key) === wantedColumn) ?? columnId;
      if (!rowKeys.includes(resolvedColumnId)) {
        toast.error(`No column named "${columnId}" exists in row ${rowIndex}.`);
        return;
      }

      const nextRow = {
        ...tableRows[rowIndex],
        [resolvedColumnId]: newValue,
      } as unknown as TransactionRecord;

      handleSectionAction({
        type: "editTableRow",
        sectionId: targetSection.id,
        row: nextRow,
        index: rowIndex,
      });
    },
    onAddRow: (sectionId: string) => {
      const targetSection = findSectionForCopilot(sectionId);
      if (!targetSection) {
        toast.error(`No section named "${sectionId}" exists in this property.`);
        return;
      }

      handleSectionAction({
        type: "addTableRow",
        sectionId: targetSection.id,
        row: createEmptyTableRow(targetSection),
      });
    },
    onDeleteRow: (sectionId: string, rowIndex: number) => {
      const targetSection = findSectionForCopilot(sectionId);
      if (!targetSection) {
        toast.error(`No section named "${sectionId}" exists in this property.`);
        return;
      }

      const tableRows = (targetSection.tableData ?? []) as Array<Record<string, unknown>>;
      if (rowIndex < 0 || rowIndex >= tableRows.length) {
        toast.error(`Row index ${rowIndex} does not exist for "${targetSection.name}".`);
        return;
      }

      handleSectionAction({
        type: "deleteTableRow",
        sectionId: targetSection.id,
        index: rowIndex,
      });
    },
    onRequestDeleteRow: (sectionId: string, rowIndex: number) => {
      const targetSection = findSectionForCopilot(sectionId);
      if (!targetSection) {
        toast.error(`No section named "${sectionId}" exists in this property.`);
        return;
      }

      setCopilotDetailDeleteTrigger({
        requestId: Date.now(),
        type: "row",
        sectionId: targetSection.id,
        rowIndex,
      });
    },
    onDeleteTable: (sectionId: string) => {
      const targetSection = findSectionForCopilot(sectionId);
      if (!targetSection) {
        toast.error(`No section named "${sectionId}" exists in this property.`);
        return;
      }

      handleSectionAction({
        type: "deleteSection",
        sectionId: targetSection.id,
      });
    },
    onRequestDeleteTable: (sectionId: string) => {
      const targetSection = findSectionForCopilot(sectionId);
      if (!targetSection) {
        toast.error(`No section named "${sectionId}" exists in this property.`);
        return;
      }

      setCopilotDetailDeleteTrigger({
        requestId: Date.now(),
        type: "table",
        sectionId: targetSection.id,
      });
    },
    onAddSWOTItem: (section: keyof SWOTAnalysis, newItem) => {
      if (!hasGeneratedSwot(swotAnalysisState)) {
        toast.info("No SWOT is generated yet. Please generate SWOT first.");
        setSaveDialogMode("swot");
        setOpen({ saveConfirm: true });
        return;
      }

      setSwotAnalysisState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          [section]: [...(prev[section] ?? []), newItem],
        };
      });
      setHasUnsavedChanges(true);
      setActiveTab("swot");
    },
    onEditSWOTItem: (section: keyof SWOTAnalysis, index?: number, newItem?) => {
      if (!hasGeneratedSwot(swotAnalysisState)) {
        toast.info("No SWOT is generated yet. Please generate SWOT first.");
        setSaveDialogMode("swot");
        setOpen({ saveConfirm: true });
        return;
      }
      if (typeof index !== "number" || !newItem) {
        toast.error("Unable to edit SWOT item: invalid item index.");
        return;
      }

      setSwotAnalysisState((prev) => {
        if (!prev) return prev;
        if (index < 0 || index >= (prev[section] ?? []).length) return prev;

        const nextItems = [...(prev[section] ?? [])];
        nextItems[index] = {
          ...nextItems[index],
          text: newItem.text,
        };

        return {
          ...prev,
          [section]: nextItems,
        };
      });
      setHasUnsavedChanges(true);
      setActiveTab("swot");
    },
    onDeleteSWOTItem: (section: keyof SWOTAnalysis, index: number) => {
      if (!hasGeneratedSwot(swotAnalysisState)) {
        toast.info("No SWOT is generated yet. Please generate SWOT first.");
        setSaveDialogMode("swot");
        setOpen({ saveConfirm: true });
        return;
      }
      if (index < 0) {
        toast.error("Unable to delete SWOT item: invalid item index.");
        return;
      }

      setSwotAnalysisState((prev) => {
        if (!prev) return prev;
        if (index >= (prev[section] ?? []).length) return prev;

        return {
          ...prev,
          [section]: (prev[section] ?? []).filter((_item, itemIndex) => itemIndex !== index),
        };
      });
      setHasUnsavedChanges(true);
      setActiveTab("swot");
    },
    onDeleteSWOTItemsByRange: (section: keyof SWOTAnalysis, mode: "first" | "last", count: number) => {
      if (!hasGeneratedSwot(swotAnalysisState)) {
        toast.info("No SWOT is generated yet. Please generate SWOT first.");
        setSaveDialogMode("swot");
        setOpen({ saveConfirm: true });
        return;
      }
      if (count <= 0) {
        toast.error("Unable to delete SWOT items: invalid item count.");
        return;
      }

      setSwotAnalysisState((prev) => {
        if (!prev) return prev;

        const currentItems = prev[section] ?? [];
        if (currentItems.length === 0) return prev;

        const deleteCount = Math.min(count, currentItems.length);
        const nextItems =
          mode === "first"
            ? currentItems.slice(deleteCount)
            : currentItems.slice(0, currentItems.length - deleteCount);

        return {
          ...prev,
          [section]: nextItems,
        };
      });

      setHasUnsavedChanges(true);
      setActiveTab("swot");
    },
    onRequestDeleteSWOTItem: (section: keyof SWOTAnalysis, index: number) => {
      const item = (swotAnalysisState?.[section] ?? [])[index];
      if (!item) {
        toast.error("Unable to delete SWOT item: item not found.");
        return;
      }
      setActiveTab("swot");
      setCopilotSwotDeleteTrigger({
        requestId: Date.now(),
        section,
        itemId: item.id,
      });
    },
    onRequestAddCustomField: ({ sectionId, fieldLabel, fieldValue }) => {
      setActiveTab("detail");
      setCopilotCustomFieldFormTrigger({
        requestId: Date.now(),
        mode: "add",
        sectionId: sectionId || undefined,
        fieldName: fieldLabel,
        fieldValue,
      });
    },
    onRequestEditCustomField: ({ sectionId, fieldName, fieldValue }) => {
      setActiveTab("detail");

      const match = findCustomFieldForCopilot(fieldName, sectionId);
      if (!match) {
        toast.error(`No custom field named "${fieldName}" was found.`);
        return;
      }

      handleSectionAction({
        type: "editField",
        sectionId: match.section.id,
        fieldName: match.field.name,
        value: fieldValue ?? "",
      });
    },
    onEditConflict: (fieldName: string, resolutionValue: string) => {
      const resolvedFieldName = resolveConflictFieldName(fieldName);
      if (!resolvedFieldName) {
        toast.error(`No conflict field named "${fieldName}" exists.`);
        return;
      }
      handleConflictValueChange(resolvedFieldName, resolveConflictSource(resolvedFieldName), resolutionValue);
    },
    onResolveConflict: (resolution: Record<string, string>) => {
      const plans = Object.entries(resolution).flatMap(([fieldName, value]) => {
        const resolvedFieldName = resolveConflictFieldName(fieldName);
        if (!resolvedFieldName) {
          toast.error(`No conflict field named "${fieldName}" exists.`);
          return [];
        }
        const conflict = conflicts.find((c) => c.field === resolvedFieldName);
        const matchingSource = conflict?.sources?.find(
          (src) => typeof src.value === "string" && src.value === value,
        );
        const plan = buildConflictResolutionPlan(
          resolvedFieldName,
          matchingSource?.source ?? resolveConflictSource(resolvedFieldName),
          matchingSource ? undefined : value,
        );
        return plan ? [plan] : [];
      });
      applyConflictResolutionPlans(plans);
    },
    onResolveAllConflicts: (resolutions: Record<string, string>) => {
      const plans = Object.entries(resolutions).flatMap(([fieldName, value]) => {
        const resolvedFieldName = resolveConflictFieldName(fieldName);
        if (!resolvedFieldName) {
          toast.error(`No conflict field named "${fieldName}" exists.`);
          return [];
        }
        const conflict = conflicts.find((c) => c.field === resolvedFieldName);
        const matchingSource = conflict?.sources?.find(
          (src) => typeof src.value === "string" && src.value === value,
        );
        const plan = buildConflictResolutionPlan(
          resolvedFieldName,
          matchingSource?.source ?? resolveConflictSource(resolvedFieldName),
          matchingSource ? undefined : value,
        );
        return plan ? [plan] : [];
      });
      applyConflictResolutionPlans(plans);
    },
    onResolveAllConflictsBySource: (source: string) => {
      const normalizedSource = String(source ?? "").trim().toLowerCase();
      if (!normalizedSource) {
        toast.error("Please specify a source (database, web, or document).");
        return;
      }

      const plans: ConflictResolutionPlan[] = [];
      const skipped: string[] = [];

      conflicts.forEach((conflict) => {
        if (conflict.isResolved) return;

        const matchingSource = conflict.sources?.find(
          (entry) => String(entry.source ?? "").toLowerCase() === normalizedSource,
        );

        if (!matchingSource || matchingSource.value == null) {
          skipped.push(conflict.label || conflict.field);
          return;
        }

        const plan = buildConflictResolutionPlan(conflict.field, matchingSource.source);
        if (plan) plans.push(plan);
      });

      if (plans.length === 0) {
        toast.error(`No conflicts could be resolved using the "${normalizedSource}" source.`);
        return;
      }

      applyConflictResolutionPlans(plans);

      if (skipped.length > 0) {
        toast.info(
          `Skipped ${skipped.length} conflict${skipped.length === 1 ? "" : "s"} ` +
            `with no "${normalizedSource}" value: ${skipped.join(", ")}.`,
        );
      }
    },
    onDiscardConflicts: (fieldName: string) => {
      const resolvedFieldName = resolveConflictFieldName(fieldName);
      if (!resolvedFieldName) {
        toast.error(`No conflict field named "${fieldName}" exists.`);
        return;
      }
      handleDiscardConflictValue(resolvedFieldName);
    },
    onDiscardAllConflicts: () => handleDiscardAllConflictValues(),
  };

  return (
    <CopilotComposerModeProvider>
      <CopilotPropertyProvider>
        <>
          <div className="flex-1 p-6 h-[calc(100vh-68px)] min-h-0 flex flex-col overflow-hidden">
            <PropertyDetailToolbar
              propertyAddress={String(propertyAddress)}
              isRegeneratingDetails={isRefetchingPropertyDetails}
              openRegenerateDialog={open.swotRegenerateConfirm}
              setOpenRegenerateDialog={(value) => setOpen({ swotRegenerateConfirm: value })}
              propertyDetailsId={propertyDetails?.propertyId}
              onOpenMap={handleOpenCurrentPropertyOnMap}
              onRegenerateDetails={handleRegeneratePropertyDetails}
              onOpenDocuments={() => setOpen({ documentsDialog: true })}
              onSaveChanges={handleSaveChanges}
            />

            <div className="flex-1 min-h-0 bg-white rounded-t-xl shadow-sm border border-ash-150 w-full mx-auto flex flex-col overflow-hidden">
              {propertyDetails ? (
                <>
                  <div className="shrink-0 bg-white">
                    <PropertyViewTabs
                      activeTab={activeTab}
                      onTabChange={(tab) => {
                        setActiveTab(tab as ActiveTab);
                        setSearchQuery("");
                      }}
                      conflicts={conflicts}
                      onOpenCustomFieldDrawer={() => {
                        setOpen({ customFieldDrawer: true });
                      }}
                      searchQuery={searchQuery}
                      onSearchChange={setSearchQuery}
                    />
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto">{renderTabContent()}</div>
                </>
              ) : (
                <div className="p-12 text-center">
                  <div className="w-16 h-16 bg-ash-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Search className="w-8 h-8 text-ash-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-forest-900 mb-2">No Property Found</h3>
                  <p className="text-ash-600 max-w-md mx-auto">
                    We couldn't find any property matching your search. Please try a different address or parcel number.
                  </p>
                </div>
              )}
            </div>
          </div>

          <SaveConfirmDialog
            conflicts={conflicts}
            open={open.saveConfirm}
            onOpenChange={(value) => {
              if (!value) {
                setOpen({ saveConfirm: false });
              }
            }}
            onConfirm={handleConfirmSave}
            onCancel={() => {
              if (open.saveConfirm) setOpen({ saveConfirm: false });
            }}
            swotAnalysis={swotAnalysisState}
            isUpdating={isUpdatingProperty}
            selectedComparablesCount={selectedComparables.length}
            mode={saveDialogMode}
            hasUnsavedChanges={hasUnsavedChanges}
            unresolvedConflictsCount={unresolvedConflictsCount}
          />

          <ReportViewerModal
            open={open.reportViewer}
            onOpenChange={(value) => {
              if (!value) {
                setOpen({ reportViewer: false });
              }
            }}
            reportType="Insight"
            address={String(propertyAddress)}
            propertyId={String(propertyDetails?.propertyId)}
          />

          <StreetViewModal
            isOpen={open.mapModal}
            onClose={() => setOpen({ mapModal: false })}
            address={mapModalState.address}
            openMode="full"
            defaultViewMode={mapModalState.viewMode ?? "satellite"}
            hideSidebar={false}
            initialCoordinates={
              mapModalState.coordinates ?? { lat: Number(mapMainProperty().latitude), lng: Number(mapMainProperty().longitude) }
            }
            mainProperty={mapMainProperty()}
            comparableProperties={comparablePropertiesResponse ?? []}
            onFindComparables={() => setComparableSearch(true)}
            isSearchingComparable={isComparablesLoading}
          />

          <DocumentListing
            open={open}
            setOpen={setOpen}
            propertyId={propertyDetails?.propertyId}
            onUploadLoaderStateChange={setUploadLoaderState}
          />
          <PropertyCopilotPopup
            actions={STUB_PROPERTY_COPILOT_ACTIONS}
            propertyData={propertyData as unknown as unknown as PropertyDetailsData}
            propertyId={propertyDetails?.propertyId}
            sections={sections}
            conflicts={conflicts}
            comparableProperties={comparablePropertiesResponse ?? []}
            selectedComparables={selectedComparables}
            swotAnalysis={swotAnalysisState}
            isGeneratingSWOT={false}
            activeTab={activeTab}
          />
          <LeaveGuard when={hasUnsavedChanges} />
        </>
      </CopilotPropertyProvider>
    </CopilotComposerModeProvider>
  );
};

export default PropertyDetailPage;