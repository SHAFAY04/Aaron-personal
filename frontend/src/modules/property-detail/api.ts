import { PropertyViewSectionEnum } from "@/constants/enums";
import {
  PropertyListingPayload,
  PropertyListingResponse,
  PropertyLocationResponse,
  PropertyDetailsData,
  PropertyUpdatePayload,
  UploadPropertyDocumentResponse,
  PropertyDocumentListingResponse,
  ComparablePropertyResponse,
  ComparableListingPayload,
  PropertyTypeResponse,
} from "./types";
import api from "@/utils/axios";

const BASE_URL = "/api/property";

export const getPropertyListing = async (payload: PropertyListingPayload) => {
	const response: PropertyListingResponse = await api.post("/property/property-view-listing", payload);
	return response;
}

export const getLocations = async (payload:{search?: string, page?: number, size?: number}) => {
  const response: PropertyLocationResponse = await api.post("/property/location-counts", payload);
  return response;
}

export const getPropertyDetails = async (payload: {
  includeWebData?: boolean;
  includeAssessorData?: boolean;
  propertyId?: number;
  realestatePropertyId?: number;
}) => {
  const requestPayload= {
    includeWebData: payload.includeWebData ?? true, // default to true if not provided
    includeAssessorData: payload.includeAssessorData ?? true, // default to true if not provided
    ...(payload.realestatePropertyId
      ? { realestatePropertyId: payload.realestatePropertyId }
      : { propertyId: payload.propertyId }),
  };

  const response: PropertyDetailsData = await api.post(
    `/property/property-details`,
    requestPayload,
    { timeout: 300000 }
  );

  return response;
};

export const deleteProperty = async (propertyIds?: number[]) => {
  const response = await api.delete(`/property/delete-multi-property-data`, { data: {propertyIds: propertyIds} });
  return response;
}

export const updatePropertyDetails = async (payload: PropertyUpdatePayload) => {
  const response = await api.patch(`/property/property-view`, payload, { timeout: 100000 });
  return response;
}

export const getComparableProperties = async (payload: ComparableListingPayload) => {
  const response: ComparablePropertyResponse[] = await api.post(`/property-comparable/comparable-listing`, payload);
  return response;
}

export const uploadPropertyDocument = async (payload: {isPublic?: boolean, fileName?: string, mediaType?: string, meta:{name?: string, extension?: string, mime_type?: string, size?: number}}) => {
  const response: UploadPropertyDocumentResponse = await api.post(`/media/createUpload`, payload);
  return response;
}

export const processPropertyDocument = async (payload: {mediaId?: number, propertyId?: number}) => {
  const response = await api.post(`/property-document/process-upload`, payload);
  return response;
}

export const processPropertyDocumentList = async (payload: {items: {mediaId?: number, propertyId?: number}[]}) => {
  const response: UploadPropertyDocumentResponse[] = await api.post(`/property-document/process-upload-list`, payload,{timeout: 300000});
  return response;
}

export const getPropertyDocument = async (propertyId?: number) => {
  const response: PropertyDocumentListingResponse = await api.get(`/property-document/document-listing/${propertyId}`);
  return response;
}

export const getPropertyDocumentDetail = async (documentId?: number) => {
  const response = await api.get(`/property-document/document/${documentId}`);
  return response;
}

export const deletePropertyDocument = async (documentId?: number) => {
  const response = await api.delete(`/property-document/document-delete/${documentId}`);
  return response;
}

export const generatePropertySWOT = async (payload: {propertyId?: number, instructions?: string, existingSwotData?: {strengths?: string[], weaknesses?: string[], opportunities?: string[], threats?: string[]}}) => {
  const response = await api.post(`/property-swot/generate`, payload);
  return response;
}

export const updatePropertySWOT = async (payload: {id?: number, strengths?: string[], weaknesses?: string[], opportunities?: string[], threats?: string[]}) => {
  const response = await api.patch(`/property-swot/update`, payload);
  return response;
}

export const getPropertySWOT = async (propertyId?: number) => {
  const response = await api.get(`/property-swot/by-property-id/${propertyId}`);
  return response;
}

export const getCustomFieldListing = async (payload:{page?: number, size?: number, search?: string}) => {
  const response = await api.post(`/custom-field/listing`, payload);
  return response;
}

export const deleteCustomField = async (customFieldId?: number) => {
  const response = await api.delete(`/custom-field/${customFieldId}`);
  return response;
}

export const addCustomField = async (payload: {keyName?: string, section?: PropertyViewSectionEnum}) => {
  const response = await api.post(`/custom-field/create`, payload);
  return response;
}

export const getPropertyTypes = async (payload: {search?: string, page?: number, size?: number}) => {
  const response: PropertyTypeResponse = await api.post(`/property/property-view-listing/property-types`, payload);
  return response;
}

export const getComparablePropertyTypes = async (payload: {search?: string, page?: number, size?: number}) => {
  const response: PropertyTypeResponse = await api.post(`/property-comparable/comparable-listing/property-types`, payload);
  return response;
}