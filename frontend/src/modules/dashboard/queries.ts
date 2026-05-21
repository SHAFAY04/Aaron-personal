import { useQuery } from "@tanstack/react-query";
import { getDashboardStats, getRecentProperty } from "./api";

export const useGetDashboardStats = () => {
  const query = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: getDashboardStats,
  });
  const { data, isPending, isError, isSuccess, error } = query;
  return { data, isPending, isError, isSuccess, error };
};

export const useGetRecentProperty = () => {
  const query = useQuery({
    queryKey: ["recent-property"],
    queryFn: getRecentProperty,
  });
  const { data, isPending, isError, isSuccess, error } = query;
  return { data, isPending, isError, isSuccess, error };
};