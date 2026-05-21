// Property field types
export interface PropertyReference {
  mediaId?: number | null;
  link?: string | null;
  chip?: string;
}

export interface ReferencedValue<T = unknown> {
  value: T;
  reference?: PropertyReference;
}

export interface ReferencedSectionData<T = Record<string, unknown>> {
  data: T;
  reference?: PropertyReference;
}

export type PropertyFieldValueType =
  | "scalar"
  | "array-string"
  | "array-number"
  | "array-object"
  | "array-mixed";

export interface PropertyField {
  name: string;
  label: string;
  value: string;
  originalRawValue?: unknown;
  dataPath?: string;
  displayAsList?: boolean;
  editable?: boolean;
  customFieldId?: number;
  isCustomField?: boolean;
  isModified?: boolean;
  originalValue?: string;
  reference?: PropertyReference;
  originalReference?: PropertyReference;
  customFieldSection?: number | string;
  customFieldSectionLabel?: string;
  /** When set, this field maps to webData[webGroupKey] at path webLeafKey (segments joined by "|"). */
  webGroupKey?: string;
  webLeafKey?: string;
}

export type TransactionCellValue = string | ReferencedValue<string>;

export interface TransactionRecord {
  date: TransactionCellValue;
  transactionType: TransactionCellValue;
  price: TransactionCellValue;
  pricePerSF: TransactionCellValue;
  seller: TransactionCellValue;
  buyer: TransactionCellValue;
  instrument: TransactionCellValue;
  source: TransactionCellValue;
  purchaseMethod: TransactionCellValue;
}

export interface PropertyFieldSection {
  id: string;
  name: string;
  type: 'grid' | 'table' | 'text';
  source?: 'core' | 'web' | 'document';
  dataPath?: string;
  fields?: PropertyField[];
  /** Chain-of-title uses TransactionRecord[]; other API tables use arbitrary row objects. */
  tableData?: TransactionRecord[] | Record<string, string>[];
  originalTableData?: TransactionRecord[] | Record<string, string>[];
  textContent?: string;
  reference?: PropertyReference;
  isModified?: boolean;
  /** When true, render table as read-only DataTable with dynamic columns (not chain-of-title editor). */
  dynamicTable?: boolean;
  hint?: string;
  /** Source display prefix (e.g., "Excess Value from Web") for web/document sections */
  sourceDisplayName?: string;
  /** Source group title under web/document (e.g., "Assessor") */
  sourceGroupName?: string;
  /** Source group reference metadata for icon and chip */
  sourceGroupReference?: PropertyReference;
}

export interface ConflictSourceEntry {
  tag: string;
  value: string | null;
  reference?: PropertyReference;
}

export interface ApiConflict {
  key: string;
  dbValue?: string;
  webValue?: string;
  values?: ConflictSourceEntry[];
  status: "conflict" | "db_only" | "web_only" | "match";
}

export interface ChainOfTitleConflictField {
  key: string;
  dbValue?: string;
  webValue?: string;
  values?: ConflictSourceEntry[];
  status: "conflict" | "match" | "web_only" | "db_only";
}

export interface ChainOfTitleConflictRecord {
  recordStatus: "match" | "web_only" | "db_only" | "conflict";
  fields: ChainOfTitleConflictField[];
}

export interface ChainOfTitleConflictData {
  sources?: ChainOfTitleConflictSource[];
  dbValue: Record<string, TransactionCellValue | null>[];
  webValue: Record<string, TransactionCellValue | null>[];
  dbTag?: string;
  webTag?: string;
}

export interface ChainOfTitleConflictSource {
  tag: string;
  reference?: PropertyReference;
  data: Record<string, TransactionCellValue | null>[];
}

export interface ConflictsApiResponse {
  fields: ApiConflict[];
  chainOfTitle?: ChainOfTitleConflictData | ChainOfTitleConflictSource[] | ChainOfTitleConflictRecord[] | [];
}

export const SWOT_ITEM_MAX_LENGTH = 250;
export const SWOT_ITEMS_PER_SECTION_MAX = 10;

export interface ConflictingField {
  field: string;
  label: string;
  database: string | TransactionRecord[] | null;
  web: string | TransactionRecord[];
  document?: string | TransactionRecord[];
  sources?: Array<{
    source: string;
    label: string;
    tag?: string;
    value: string | TransactionRecord[] | null;
    /** Snapshot of the original source value for accurate modified detection. */
    originalValue?: string | TransactionRecord[] | null;
    reference?: PropertyReference;
  }>;
  selected: string;
  isResolved?: boolean;
}
export interface ComparableProperty {
  id: string;
  /** External parcel / listing id when different from internal `id` */
  realestatePropertyId?: string;
  address: string;
  city: string;
  propertyType: string;
  subtype?: string;
  grossBuildingArea: number; // or siteArea for land
  siteSize?: number; // in sqft
  salePrice: number;
  saleDate: string;
  pricePerSf: number;
  /** Preformatted labels for API string values ($0, N/A, "1234 sqft", etc.) */
  buildingAreaLabel?: string;
  siteSizeLabel?: string;
  salePriceLabel?: string;
  pricePerSfLabel?: string;
  zoning?: string;
  yearBuilt?: string;
  distance: number;
  isActive?: boolean;
  notes?: string;
  tags?: string[];
  latitude?: number;
  longitude?: number;
}

export interface SWOTItem {
  id: string;
  text: string;
}

export interface SWOTAnalysis {
  strengths: SWOTItem[];
  weaknesses: SWOTItem[];
  opportunities: SWOTItem[];
  threats: SWOTItem[];
}

export type ActiveTab = "detail" | "conflicts" | "comparable" | "swot";

export type MarkerData = {
  id: string;
  address: string;
  isMain: boolean;
  comparableIndex: number;
  position: [number, number];
};

export type PropertyDetails = {
  address?: string;
  type?: string;
  buildingArea?: string | number;
  siteSize?: string | number;
  salePrice?: string | number;
  saleDate?: string;
  pricePerSf?: string | number;
  zoning?: string;
  yearBuilt?: string;
};

export type StreetViewState = { isOpen: boolean; address: string; coordinates?: { lat: number; lng: number } };

export type ConflictValue = ConflictingField["database"] | ConflictingField["web"] | ConflictingField["document"];
export type ConflictSource = string;