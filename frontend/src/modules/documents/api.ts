import api from "@/utils/axios";
import { DocumentListingPayload, DocumentListingResponse } from "./types";
import { PropertyDocumentStatusEnum } from "@/constants/enums";

const API_BASE_URL = "/property-market-context-document";

export const getDocumentList = async ( payload: DocumentListingPayload ) => {
  const response: DocumentListingResponse = await api.post(`${API_BASE_URL}/document-listing`, payload);
  return response;
}

export const getDocument = async (documentId: number) => {
  const response: DocumentListingResponse = await api.get(`${API_BASE_URL}/document/${documentId}`);
  return response;
}

export const processDocument = async (payload:{mediaId?: number[]}) => {
  const response = await api.post(`${API_BASE_URL}/process-upload`, payload);
  return response;
}

export const processDocuments = async (payload:{items:{mediaId?: number}[]}) => {
  const response = await api.post(`${API_BASE_URL}/process-upload-list`, payload);
  return response;
}

export const deleteDocument = async (documentIds?: number[]) => {
  const response = await api.delete(`${API_BASE_URL}/document-delete-multi`, { data: { documentIds: documentIds } });
  return response;
}

export const getDocumentInfo = async (payload: { userQuery: string }) => {
  return api.post(`${API_BASE_URL}/answer-query`, payload);
};