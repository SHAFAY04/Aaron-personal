import { SortEnum, ReportStatusEnum } from "@/constants/enums";

export interface PropertyDetailReponseType {
	data: {
		propertyInfo: { address: { address: string; label: string; city?: string; state?: string } };
		lotInfo: { apn: string };
		id: number;
	};
}

export interface ReportListingItem {
	id?: number | string;
	htmlContent: string;
	version: number;
	isCustom: boolean;
	propertyId: number;
	apn: string;
	address: string;
	property?: string;
	propertyName?: string;
	location?: string;
	city?: string;
	state: string;
	zip: string;
	county: string;
	type?: string;
	subtype?: string;
	propertyType?: string;
	propertySubtype?: string;
	status?: string;
	createdAt?: string;
	created?: string;
}

export type ReportListingParams = {
	search?: string;
	status?: string | ReportStatusEnum;
	page?: number;
	size?: number;
	sortOrder?: SortEnum;
	sortBy?: string;
};

export type ReportListingResponse = {
  data: ReportListingItem[]
  total: number
  page: number
  size: number
}