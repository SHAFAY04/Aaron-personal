import { PropertyDocumentStatusEnum, SortEnum } from "@/constants/enums";

export interface DocumentListingResponse {
  total: number;
  data: Document[];
  page: number;
  size: number;
}

export interface DocumentListingPayload {
	search?: string, 
	status?: PropertyDocumentStatusEnum, 
	filters?:{startDate?: string, endDate?: string}, 
	page?: number, 
	size?: number, 
	sortOrder?: SortEnum, 
	sortBy?: string,
}

export interface Document {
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