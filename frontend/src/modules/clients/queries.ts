import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient, deleteClient, deleteClientReport, getClientList, getClientReports, searchClients, sendReportToClient, updateClient, viewClientReport } from "./api";
import { ClientListingPayload, ClientReportsListingPayload, CreateClientPayload, UpdateClientPayload } from "./types";

export const useGetClientList = (payload: ClientListingPayload) => {
  const query = useQuery({
    queryKey: ["clientListing", payload],  
    queryFn: () => getClientList(payload),
  });
  const { data, isPending, isError, isSuccess, error } = query;
  return { data, isPending, isError, isSuccess, error };
}

export const useInfiniteClientListing = (search: string, enabled?: boolean) =>
  useInfiniteQuery({
    queryKey: ["infiniteClientListing", search],
    queryFn: ({ pageParam }) => getClientList({ search, page: pageParam as number }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) =>
      allPages.flatMap(p => p.data).length < lastPage.total ? allPages.length + 1 : undefined,
    enabled
  });

export const useGetClientReports = (clientId?: number, payload: ClientReportsListingPayload = {}) => {
  const query = useQuery({
    queryKey: ["clientReports", clientId, payload],
    queryFn: () => getClientReports(clientId, payload),
  });
  const { data, isPending, isError, isSuccess, error } = query;
  return { data, isPending, isError, isSuccess, error };
}

export const useClientReport = (reportId?: number) => {
  const query = useQuery({
    queryKey: ["clientReport", reportId],
    queryFn: () => viewClientReport(reportId),
  });
  const { data, isPending, isError, isSuccess, error } = query;
  return { data, isPending, isError, isSuccess, error };
}

export const useSendReportToClient = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({id}: {id?: number}) => sendReportToClient(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clientListing"] });
    }
  });
  const { mutate, isPending, isError, isSuccess, error, variables } = mutation;
  return { mutate, isPending, isError, isSuccess, error, variables };
}

export const useViewClientReport = (reportId?: number) => {
  const mutation = useMutation({
    mutationFn: () => viewClientReport(reportId),
  });
  const { mutate, isPending, isError, isSuccess, error } = mutation;
  return { mutate, isPending, isError, isSuccess, error };
}

export const useCreateClient = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (payload: CreateClientPayload) => createClient(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clientListing"] });
    },
  });
  return mutation;
}

export const useUpdateClient = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ clientId, payload }: { clientId: number; payload: UpdateClientPayload }) =>
      updateClient(clientId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clientListing"] });
      queryClient.refetchQueries({ queryKey: ["clientSearch"] });
    },
  });
  return mutation;
}

export const useDeleteClient = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (clientId: number) => deleteClient(clientId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clientListing"] });
      queryClient.refetchQueries({ queryKey: ["clientSearch"] });
    },
  });
  return mutation;
}

export const useDeleteClientReport = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (clientReportDocumentId: number) => deleteClientReport(clientReportDocumentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clientReports"] });
      queryClient.invalidateQueries({ queryKey: ["clientListing"] });
      queryClient.refetchQueries({ queryKey: ["clientSearch"] });
    },
  });
  return mutation;
}

export const useSearchClients = (query: string) => {
  return useQuery({
    queryKey: ["clientSearch", query],
    queryFn: () => searchClients(query),
    enabled: query.trim().length > 0,
  });
}