import api from "../../utils/axios";
import { PropertyDetailReponseType, ReportListingItem, ReportListingParams, ReportListingResponse } from "./types";

export const autoCompleteAddress = async (payload: { search: string; search_types: string[] }) => {
	const response = await api.post("/realestateapi/auto-complete", payload);
	return response;
};

export const viewReport = async (payload: { propertyId?: number; id?: number; reportType: string; comparablePropertyIds?: number[] }) => {
	const requestPayload = payload.propertyId
		? { propertyId: payload.propertyId, reportType: payload.reportType, comparablePropertyIds: payload.comparablePropertyIds }
		: { id: payload.id, reportType: payload.reportType, comparablePropertyIds: payload.comparablePropertyIds };
	const response: Blob = await api.post("/property-report/report-view", requestPayload, {
		timeout: 30000,
		responseType: "blob",
	});
	return response;
};

export const downloadReport = async (payload: { propertyId?: number; id?: number; reportType: string }) => {
	const requestPayload = payload.propertyId
		? { propertyId: payload.propertyId, reportType: payload.reportType }
		: { id: payload.id, reportType: payload.reportType };
	const response: Blob = await api.post("/property-report/report-gen", requestPayload, {
		timeout: 30000,
		responseType: "blob",
	});
	return response;
};

export const saveReport = async (payload: { realestatePropertyId: number; reportType: string; htmlContent: string }) => {
	const response: Blob = await api.post("/property-report/custom-report-gen", payload, {
		timeout: 30000,
		responseType: "blob",
	});
	return response;
};

export const getReportListing = async (payload: ReportListingParams) => {
	const response: ReportListingResponse = await api.post("/property-report/report-listing", payload);
	return response;
};

export const saveReportWithDraft = async (payload: { propertyId?: number; id?: number; htmlContent?: string; status?: string | number }) => {
	const response: Blob = await api.patch("/property-report/save-report", payload, {
		timeout: 30000,
		responseType: "blob",
	});
	return response;
};

export const reportSendToClient = async (payload: {
	id?: number;
	propertyId?: number;
	to: { email: string; name: string }[];
}) => {
	const response = await api.post("/client/mail-to-client", payload, {
		timeout: 30000,
	});
	return response;
}

export const getPropertyDetail = async (payload: { apn?: string; realestatePropertyId?: number; propertyId?: number }) => {
	const response: PropertyDetailReponseType = await api.post("/realestateapi/property-detail", payload, {
		timeout: 30000,
	});
	return response;
};

export const searchProperty = async (payload: { apn?: string; address?: string; street?: string[]; city?: string; state?: string; county?: string; zip?: string; latitude?: number; longitude?: number }) => {
	const response = await api.post("/realestateapi/property-search", payload, {
		timeout: 30000,
	});
	return response;
};
