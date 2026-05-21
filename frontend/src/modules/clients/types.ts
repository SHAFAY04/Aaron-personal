import { SortEnum } from "@/constants/enums";

export interface ClientDateFilters {
  startDate?: string;
  endDate?: string;
}

export interface ClientListingPayload {
  search?: string;
  page?: number;
  size?: number;
  filters?: ClientDateFilters;
  sortOrder?: SortEnum;
  sortBy?: string;
}

export interface ClientReportsListingPayload {
  page?: number;
  size?: number;
  search?: string;
  sort?: SortEnum;
  filters?: ClientDateFilters;
}

export interface ClientListingItem {
  id: number;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  createdAt: string;
}

export interface ClientListingResponse {
  data: ClientListingItem[];
  total: number;
  page: number;
  size: number;
}

export interface ClientReportItem {
  id: number;
  reportDisplayName?: string;
  media?: {
    url: string;
    downloadUrl?:string;
    viewUrl?:string;
  };
  clientReportDocumentId?: number;
  propertyAddressSnapshot?: string;
  version?: number;
  sentAt: string;
  reportTypeSnapshot?: string;
}

export interface ClientReportData {
  page: number;
  size: number;
  total: number;
  data: ClientReportItem[];
}

export interface CreateClientPayload {
  name: string;
  email: string;
}

export interface UpdateClientPayload {
  name?: string;
  email?: string;
}

export interface ClientSearchResult {
  id: number;
  name: string;
  email: string;
}