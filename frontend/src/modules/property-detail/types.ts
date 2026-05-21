// Property Detail API types
import { SortEnum } from "@/constants/enums";
import { ApiConflict, ConflictsApiResponse, PropertyReference } from "@/types";

export interface SavePropertyRequest {
  propertyId: string;
  propertyData: any;
  resolvedConflicts?: string[];
  swotData?: any;
}

export interface SavePropertyResponse {
  success: boolean;
  message: string;
  propertyId: string;
}

export interface PropertyUpdatePayload {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
  propertyId?: number;
  propertyType?: string | null;
  hasConflicts?: boolean;
  isComparableFetched?: boolean;
  data: PropertyDetailsData;
}

export interface GenerateSWOTRequest {
  propertyId: string;
  propertyData: any;
  instructions?: string;
}

export interface GenerateSWOTResponse {
  success: boolean;
  swot: {
    strengths: Array<{ id: string; text: string }>;
    weaknesses: Array<{ id: string; text: string }>;
    opportunities: Array<{ id: string; text: string }>;
    threats: Array<{ id: string; text: string }>;
  };
}

export interface AnalyzeDocumentRequest {
  fieldName: string;
  image: File;
}

export interface AnalyzeDocumentResponse {
  success: boolean;
  extractedValue: string;
  confidence: number;
}

export interface PropertyListingPayload {
  search?: string;
  page: number;
  size: number;
  type?: string;
  location?: string;
  hasConflicts?: boolean;
  sortOrder?: SortEnum;
  sortBy?: string;
}

export interface PropertyListingItem {
  propertyId: string;
  propertyName: string;
  type: string;
  location: string;
  conflicts?: "Yes" | "No";
}

export interface PropertyListingResponse {
  data: PropertyListingItem[]
  total: number
  page: number
  size: number
}

export interface PropertyLocationResponse {
  data: {
    location: string;
    count: number;
  }[];
  currentPage: number;
  pageSize: number;
  total: number;
}


type PropertyScalar = string | undefined;
type PropertyValueWithReference = {
  value?: string;
  reference?: PropertyReference;
};
type PropertyDataWithReference<T> = {
  data: T;
  reference?: PropertyReference;
};
type PropertyApiValue = PropertyScalar | PropertyValueWithReference;

export interface PropertyDetailsData {
  propertyId?: number;
  id?: number;
  realestatePropertyId?: number | string;
  isWebDataFetched?: boolean;
  isComparableFetched?: boolean;
  core:
  {
    basicInfo?: {
      propertyType?: PropertyApiValue;
      parcelId?: PropertyApiValue;
      owner?: PropertyApiValue;
      occupancy?: PropertyApiValue;
      siteArea?: PropertyApiValue;
      buildingArea?: PropertyApiValue;
      zoning?: PropertyApiValue;
      yearBuilt?: PropertyApiValue;
      liens?: PropertyApiValue;
      judgments?: PropertyApiValue;
      county?: PropertyApiValue;
      currentMlsStatus?: PropertyApiValue;
      longitude?: PropertyApiValue;
      latitude?: PropertyApiValue;
      [key: string]: PropertyApiValue;
    };
    lastTransactionDetails?: {
      date?: PropertyApiValue;
      transactionType?: PropertyApiValue;
      price?: PropertyApiValue;
      pricePerSf?: PropertyApiValue;
      seller?: PropertyApiValue;
      buyer?: PropertyApiValue;
      instrument?: PropertyApiValue;
      source?: PropertyApiValue;
      purchaseMethod?: PropertyApiValue;
      [key: string]: PropertyApiValue;
    };
    location?: {
      address?: PropertyApiValue;
      county?: PropertyApiValue;
      city?: PropertyApiValue;
      state?: PropertyApiValue;
      censusTract?: PropertyApiValue;
      censusBlock?: PropertyApiValue;
      legalDescription?: PropertyApiValue;
      nearbyLandmarks?: PropertyApiValue;
      [key: string]: PropertyApiValue;
    };
    lotInformation?: {
      lotSize?: PropertyApiValue;
      lotSquareFeet?: PropertyApiValue;
      lotWidth?: PropertyApiValue;
      lotDepth?: PropertyApiValue;
      frontage?: PropertyApiValue;
      elevation?: PropertyApiValue;
      floodplain?: PropertyApiValue;
      [key: string]: PropertyApiValue;
    };
    zoningInformation?: {
      zoningDistrict?: PropertyApiValue;
      landUse?: PropertyApiValue;
      propertyUse?: PropertyApiValue;
      frontSetback?: PropertyApiValue;
      parking?: PropertyApiValue;
      apn?: PropertyApiValue;
      propertyClass?: PropertyApiValue;
      [key: string]: PropertyApiValue;
    };
    assessmentAndTaxInformation?: {
      assessmentYear?: PropertyApiValue;
      landValue?: PropertyApiValue;
      buildingValue?: PropertyApiValue;
      totalAssessed?: PropertyApiValue;
      marketValue?: PropertyApiValue;
      taxesDue?: PropertyApiValue;
      taxYear?: PropertyApiValue;
      marketLandValue?: PropertyApiValue;
      marketImprovementValue?: PropertyApiValue;
      [key: string]: PropertyApiValue;
    };
    mortgageInformation?: {
      currentMortgageBalance?: PropertyApiValue;
      mortgageHolder?: PropertyApiValue;
      monthlyPayment?: PropertyApiValue;
      loanType?: PropertyApiValue;
      equityPosition?: PropertyApiValue;
      estimatedEquity?: PropertyApiValue;
      [key: string]: PropertyApiValue;
    };
  }
  webData?: Record<string, unknown>;
  documentData?: Record<string, unknown>;
  includeWebData?: boolean;
  includeAssessorData?: boolean;
  comparablePropertyIds?: number[];
  chainOfTitle?: Array<{
    date?: PropertyApiValue;
    seller?: PropertyApiValue;
    buyer?: PropertyApiValue;
    price?: PropertyApiValue;
    pricePerSF?: PropertyApiValue;
    instrument?: PropertyApiValue;
    source?: PropertyApiValue;
    transactionType?: PropertyApiValue;
    purchaseMethod?: PropertyApiValue;
  }> | PropertyDataWithReference<Array<{
    date?: PropertyApiValue;
    seller?: PropertyApiValue;
    buyer?: PropertyApiValue;
    price?: PropertyApiValue;
    pricePerSF?: PropertyApiValue;
    instrument?: PropertyApiValue;
    source?: PropertyApiValue;
    transactionType?: PropertyApiValue;
    purchaseMethod?: PropertyApiValue;
  }>>;
  swotData?: {
    isActive?: boolean;
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  } | null;
  conflicts?: ConflictsApiResponse | ApiConflict[];
  customFields?: Array<{
    id?: number;
    customFieldId?: number;
    keyName?: string;
    sectionKey?: string;
    value?: string;
  }>;
};

export interface ComparablePropertyResponse {
  address: string;
  buildingArea: string;
  id: number;
  isActive: boolean;
  latitude: number;
  longitude: number;
  pricePerSF: string;
  realestatePropertyId: string;
  saleDate: string;
  salePrice: string;
  siteSize: string;
  type: string;
  yearBuilt: string;
  zoning: string;
}

export interface ComparableListingPayload {
  propertyId?: number;
  search?: string;
  comparablePropertyType?: string;
  comparableSaleDateFrom?: string;
  comparableSaleDateTo?: string;
}

export interface UploadPropertyDocumentResponse {
  access_key_id: string;
  secret_access_key: string;
  session_token: string;
  file_path: string;
  id: number;
  expiration: string;
}


/** Row shape from GET /property-document/document-listing/:propertyId (normalized for the UI). */
export interface PropertyDocumentRow {
  id: number;
  propertyId: number;
  name: string;
  key: string | null;
  status: number;
  createdAt: string;
  media: {
    id: number;
    type: number;
    meta: {
      name: string;
      size: number;
      extension: string;
      mime_type: string;
    },
    status: number;
    url: string;
    viewUrl: string;
    downloadUrl: string;
  }
}

export interface PropertyDocumentListingResponse {
  count: number;
  data: PropertyDocumentRow[];
}

export interface PropertyTypeResponse {
  data: string[];
  total: number;
  pageSize: number;
  currentPage: number;
}