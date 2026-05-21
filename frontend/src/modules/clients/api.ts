import api from "@/utils/axios";
import { ClientListingPayload, ClientListingResponse, ClientReportData, ClientReportsListingPayload, ClientSearchResult, CreateClientPayload, UpdateClientPayload } from "./types";


export const getClientList = async (payload: ClientListingPayload) => {
  const response: ClientListingResponse = await api.post("/client/listing", payload);
  return response;
}

export const getClientReports = async (clientId?: number, payload: ClientReportsListingPayload = {}) => {
  const response: ClientReportData = await api.post(`/client/${clientId}/reports-listing`, payload );
  return response;
}

export const sendReportToClient = async (id?: number) => {
  const response = await api.post(`/client/report-delivery/${id}/resend`);
  return response;
}

export const viewClientReport = async (id?: number) => {
  const response: { url: string } = await api.get(`/client/report-delivery/${id}/presigned-url`);
  return response;
}

export const createClient = async (payload: CreateClientPayload) => {
  const response = await api.post("/client", payload);
  return response;
}

export const updateClient = async (clientId: number, payload: UpdateClientPayload) => {
  const response = await api.patch(`/client/${clientId}`, payload);
  return response;
}

export const deleteClient = async (clientId: number) => {
  const response = await api.delete(`/client/${clientId}`);
  return response;
}

export const deleteClientReport = async (clientReportDocumentId: number) => {
  const response = await api.delete(`/client/report-delivery/${clientReportDocumentId}`);
  return response;
}

export const searchClients = async (query: string) => {
  const response: ClientSearchResult[] = await api.get(`/client/search`, { params: { q: query } });
  return response;
}