import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { deleteDocument, getDocument, getDocumentInfo, getDocumentList, processDocument, processDocuments } from "./api"
import { PropertyDocumentStatusEnum } from "@/constants/enums";
import { DocumentListingPayload } from "./types";

export const useGetDocumentList = (payload: DocumentListingPayload) => {
  const query = useQuery({
    queryKey: ['documentList', payload],
    queryFn: () => getDocumentList(payload),
    refetchInterval: ({ state }) => {
      const rows = (state?.data?.data ?? []) as Array<{ status?: number }>;
      const hasInFlight = rows.some(
        (row) => [PropertyDocumentStatusEnum.processing, PropertyDocumentStatusEnum.ready_for_processing]?.includes(row.status)
      );
      return hasInFlight ? 5000 : false;
    },
  });
  const { data, isPending, isError, isSuccess, error } = query;
  return { data, isPending, isError, isSuccess, error };
};

export const useGetDocument = (documentId: number) => {
  const query = useQuery({
    queryKey: ['document', documentId],
    queryFn: () => getDocument(documentId),
  });
  const { data, isPending, isError, isSuccess, error } = query;
  return { data, isPending, isError, isSuccess, error };
};

export const useProcessDocument = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationKey: ['processDocument'],
    mutationFn: (payload:{mediaId?: number[]}) => processDocument(payload),  
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documentList'] });
    }
  });
  const { mutate, mutateAsync, data, isPending, isError, isSuccess, error } = mutation;
  return { mutate, mutateAsync, data, isPending, isError, isSuccess, error };
};

export const useProcessDocuments = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationKey: ['processDocuments'],
    mutationFn: (payload:{items:{mediaId?: number}[]}) => processDocuments(payload),  
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documentList'] });
    }
  });
  const { mutate, mutateAsync, data, isPending, isError, isSuccess, error } = mutation;
  return { mutate, mutateAsync, data, isPending, isError, isSuccess, error };
};

export const useDeleteDocument = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationKey: ['deleteDocument'],
    mutationFn: (documentIds?: number[]) => deleteDocument(documentIds),  
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documentList'] });
    }
  });
  const { mutate, mutateAsync, data, isPending, isError, isSuccess, error } = mutation;
  return { mutate, mutateAsync, data, isPending, isError, isSuccess, error };
}

export const useGetDocumentInfo = (payload: { userQuery: string }) => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationKey: ['getDocumentInfo', payload],
    mutationFn: () => getDocumentInfo(payload),
  });
  const { mutate, mutateAsync, data, isPending, isError, isSuccess, error } = mutation;
  return { mutate, mutateAsync, data, isPending, isError, isSuccess, error };
}