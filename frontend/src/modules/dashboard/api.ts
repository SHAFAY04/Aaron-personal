import api from "@/utils/axios"
import { DashboardStatsResponse, RecentPropertyResponse } from "./types";

export const getDashboardStats = async () => {
  const response: DashboardStatsResponse = await api.get("/dashboard-stats");
  return response;
}

export const getRecentProperty = async () => {
  const response: RecentPropertyResponse = await api.get("/dashboard-stats/recent-property");
  return response;
}