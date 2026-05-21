import { useMutation, useQuery } from "@tanstack/react-query";
import { getComparablesMapDetails, getMapDetails } from "./api";
import { ComparablesMapDetailsRequestPayload, MapDetailsRequestPayload } from "./types";

export const useGetMapDetails = () => {
  const mutation = useMutation({
    mutationFn: async (payload: MapDetailsRequestPayload) => await getMapDetails(payload),
  });

  const { data, isPending, isError, mutate, isSuccess, isIdle, error } = mutation;
  return { data, isPending, isError, mutate, isSuccess, isIdle, error };
};

export const useGetComparablesMapDetails = (payload: ComparablesMapDetailsRequestPayload, enable?: boolean) => {
  return useQuery({
     queryKey: ["mapComparableProperties", payload],
     queryFn: () => getComparablesMapDetails(payload),  
     enabled: enable ?? false,
   });
};