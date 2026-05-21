import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { autoCompleteAddress, downloadReport, getPropertyDetail, getReportListing, reportSendToClient, saveReport, saveReportWithDraft, searchProperty, viewReport } from "./api";
import { ReportListingParams } from "./types";

// autocomplete address
export const useAutoCompleteAddress = () => {
	const mutation = useMutation({
		mutationFn: (payload: { search: string; search_types: string[] }) => autoCompleteAddress(payload),
	});
	const { data, isPending, isError, mutate, isSuccess, isIdle, error } = mutation;
	return { data, isPending, isError, mutate, isSuccess, isIdle, error };
};

// view report
export const useViewReport = ({
  propertyId,
  id,
  reportType,
  comparablePropertyIds,
  open,
}: {
  propertyId?: number;
  id?: number;
  reportType: string;
  open: boolean;
  comparablePropertyIds?: number[];
}) => {
  const query = useQuery({
    queryKey: ["viewReport", propertyId, id, reportType, comparablePropertyIds],
    queryFn: () => viewReport({ propertyId, id, reportType, comparablePropertyIds }),
    enabled: !!open,
    gcTime: 0,
    staleTime: 0,
  });

  return query;
};

// download report
export const useDownloadReport = () => {
	const mutation = useMutation({
		mutationFn: (payload: { propertyId?: number; id?: number; reportType: string }) => downloadReport(payload),
	});
	const { data, isPending, isError, mutate, isSuccess, isIdle, error, variables } = mutation;
	return { data, isPending, isError, mutate, isSuccess, isIdle, error, variables };
};

// save report
export const useSaveReport = () => {
	const queryClient = useQueryClient();
	const mutation = useMutation({
		mutationFn: (payload: { realestatePropertyId: number; reportType: string; htmlContent: string }) => saveReport(payload),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["reportListing"] });
		}
	});
	const { data, isPending, isError, mutate, isSuccess, isIdle, error } = mutation;
	return { data, isPending, isError, mutate, isSuccess, isIdle, error };
};

export const useGetReportListing = (params: ReportListingParams) => {
	const query = useQuery({
		queryKey: ["reportListing", params],
		queryFn: () => getReportListing(params),
	});
	const { data, isPending, isError, isSuccess, error } = query;
	return { data, isPending, isError, isSuccess, error };
}

export const useSaveReportWithDraft = () => {
	const queryClient = useQueryClient();
	const mutation = useMutation({
		mutationFn: (payload: { propertyId?: number; id?: number; htmlContent?: string; status?: string | number }) => saveReportWithDraft(payload),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["reportListing"] });
		}
	});
	const { data, isPending, isError, mutate, isSuccess, isIdle, error } = mutation;
	return { data, isPending, isError, mutate, isSuccess, isIdle, error };
}

export const useReportSendToClient = () => {
	const queryClient = useQueryClient();
	const mutation = useMutation({
		mutationFn: (payload: {
			id?: number;
			propertyId?: number;
			to: { email: string; name: string }[];
		}) => reportSendToClient(payload),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["reportListing"] });
			queryClient.refetchQueries({ queryKey: ["clientListing"] });
			queryClient.refetchQueries({ queryKey: ["clientReports"] });
		}
	});
	const { data, isPending, isError, mutate, isSuccess, isIdle, error } = mutation;
	return { data, isPending, isError, mutate, isSuccess, isIdle, error };
}

// get property details
export const useGetPropertyDetail = () => {
	const mutation = useMutation({
		mutationFn: (payload: { apn?: string; realestatePropertyId?: number; propertyId?: number }) => getPropertyDetail(payload),
	});
	const { data, isPending, isError, mutate, isSuccess, isIdle, error } = mutation;
	return { data, isPending, isError, mutate, isSuccess, isIdle, error };
};

// search property details
export const useSearchProperty = () => {
	const mutation = useMutation({
		mutationFn: (payload: { apn?: string; address?: string; street?: string[]; city?: string; state?: string; county?: string; zip?: string; latitude?: number; longitude?: number }) => searchProperty(payload),
	});
	const { data, isPending, isError, mutate, isSuccess, isIdle, error } = mutation;
	return { data, isPending, isError, mutate, isSuccess, isIdle, error };
};
