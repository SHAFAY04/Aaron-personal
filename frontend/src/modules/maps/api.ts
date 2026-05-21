import api from "@/utils/axios";
import { ComparablesMapDetailsRequestPayload, MapDetailsRequestPayload, MapDetailsResponse } from "./types";

export const getMapDetails = async (payload: MapDetailsRequestPayload) => {
  const response: MapDetailsResponse = await api.post(`/property-map/property-map-details`, payload);
  return response;
};

export const getComparablesMapDetails = async (payload: ComparablesMapDetailsRequestPayload) => {
  const response = await api.post(`/property-comparable/comparable-map-listing`, payload);
  return response;
}