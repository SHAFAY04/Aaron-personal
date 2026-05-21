import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  getPropertyListing,
  getLocations,
  getPropertyDetails,
  getComparableProperties,
  updatePropertyDetails,
  uploadPropertyDocument,
  processPropertyDocument,
  getPropertyDocument,
  deletePropertyDocument,
  deleteProperty,
  getPropertySWOT,
  generatePropertySWOT,
  updatePropertySWOT,
  getCustomFieldListing,
  deleteCustomField,
  addCustomField,
  processPropertyDocumentList,
  getPropertyDocumentDetail,
  getPropertyTypes,
  getComparablePropertyTypes,
} from './api';

import {
  PropertyListingPayload,
  PropertyDetailsData,
  PropertyUpdatePayload,
  ComparableListingPayload,
} from './types';
import {
  GetPropertyDetailStatusEnum,
  PropertyDocumentStatusEnum,
  PropertyViewSectionEnum,
} from '@/constants/enums';

export const useGetPropertyListing = (payload: PropertyListingPayload) => {
  const query = useQuery({
    queryKey: ['propertyListing', payload],
    queryFn: () => getPropertyListing(payload),
  });

  const { data, isPending, isError, isSuccess, error } = query;

  return { data, isPending, isError, isSuccess, error };
};

export const useGetLocations = (payload: {
  search?: string;
  page?: number;
  size?: number;
}) => {
  const query = useQuery({
    queryKey: ['propertyLocations', payload],
    queryFn: () => getLocations(payload),
  });
  const { data, isPending, isError, isSuccess, error } = query;

  return { data, isPending, isError, isSuccess, error };
};

export const useGetPropertyDetails = (payload: {
  propertyId?: number;
  realestatePropertyId?: number;
}) => {
  const query = useQuery({
    queryKey: ['propertyDetails', payload.propertyId],
    queryFn: () => getPropertyDetails(payload),
    refetchInterval: ({ state }) => {
      const raw = state?.data as unknown as Record<string, unknown> | undefined;
      const detail =
        (raw?.data as Record<string, unknown> | undefined) ?? raw;
      const assessorStatus = detail?.assessorStatus as number | undefined;
      const webSearchStatus = detail?.webSearchStatus as number | undefined;
      const isFetchingProperty =
        assessorStatus === GetPropertyDetailStatusEnum.fetching ||
        webSearchStatus === GetPropertyDetailStatusEnum.fetching;
      return isFetchingProperty ? 30000 : false;
    },
  });
  const { data, isPending, isFetching, isError, isSuccess, error, refetch } =
    query;
  return { data, isPending, isFetching, isError, isSuccess, error, refetch };
};

export const useUpdatePropertyDetails = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (payload: PropertyUpdatePayload) =>
      updatePropertyDetails(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['propertyDetails'] });
      queryClient.refetchQueries({ queryKey: ['propertyTypes'] });
      queryClient.refetchQueries({ queryKey: ['comparablePropertyTypes'] });
    },
  });
  const { data, isPending, isError, mutate, isSuccess, isIdle, error } =
    mutation;
  return { data, isPending, isError, mutate, isSuccess, isIdle, error };
};

export const useDeleteProperty = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (propertyIds?: number[]) => deleteProperty(propertyIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['propertyListing'] });
      queryClient.refetchQueries({ queryKey: ['reportListing'] });
      queryClient.removeQueries({ queryKey: ['propertyDetails'] });
      queryClient.removeQueries({ queryKey: ['propertySWOT'] });
      queryClient.removeQueries({ queryKey: ['propertyDocument'] });
      queryClient.removeQueries({ queryKey: ['comparableProperties'] });
    },
  });
  const { data, isPending, isError, mutate, isSuccess, isIdle, error } =
    mutation;
  return { data, isPending, isError, mutate, isSuccess, isIdle, error };
};

export const useGetComparableProperties = (
  payload: ComparableListingPayload,
  enable?: boolean,
) => {
  return useQuery({
    queryKey: ['comparableProperties', payload],
    queryFn: () => getComparableProperties(payload),
    enabled: enable ?? false,
  });
};

export const useUploadPropertyDocument = () => {
  const mutation = useMutation({
    mutationFn: (payload: {
      isPublic?: boolean;
      fileName?: string;
      mediaType?: string;
      meta: {
        name?: string;
        extension?: string;
        mime_type?: string;
        size?: number;
      };
    }) => uploadPropertyDocument(payload),
  });
  const {
    data,
    isPending,
    isError,
    mutate,
    mutateAsync,
    isSuccess,
    isIdle,
    error,
  } = mutation;
  return {
    data,
    isPending,
    isError,
    mutate,
    mutateAsync,
    isSuccess,
    isIdle,
    error,
  };
};

export const useGetPropertyDocument = (
  propertyId?: number,
  options?: { enabled?: boolean },
) => {
  const shouldFetch = Boolean(propertyId) && (options?.enabled ?? true);
  const query = useQuery({
    queryKey: ['propertyDocument', propertyId],
    queryFn: () => getPropertyDocument(propertyId),
    enabled: shouldFetch,
    refetchInterval: ({ state }) => {
      const rows = (state?.data?.data ?? []) as Array<{ status?: number }>;
      const hasInFlight = rows.some(
        (row) =>
          row?.status === PropertyDocumentStatusEnum.processing ||
          row?.status === PropertyDocumentStatusEnum.ready_for_processing,
      );
      return hasInFlight ? 5000 : false;
    },
  });
  const { data, isPending, isError, isSuccess, error } = query;
  return { data, isPending, isError, isSuccess, error };
};

export const useGetPropertyDocumentDetail = (documentId?: number) => {
  const query = useQuery({
    queryKey: ['propertyDocumentDetail', documentId],
    queryFn: () => getPropertyDocumentDetail(documentId),
    refetchInterval: ({ state }) => {
      const document = state?.data?.data || [];
      const hasProcessingDocument = [
        PropertyDocumentStatusEnum.processing,
        PropertyDocumentStatusEnum.ready_for_processing,
      ]?.includes(document?.status);

      return hasProcessingDocument ? 5000 : false;
    },
  });
  const { data, isPending, isError, isSuccess, error } = query;
  return { data, isPending, isError, isSuccess, error };
};

export const useProcessPropertyDocument = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (payload: { mediaId?: number; propertyId?: number }) =>
      processPropertyDocument(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['propertyDocument'] });
      queryClient.invalidateQueries({ queryKey: ['propertyDetails'] });
    },
  });
  const {
    data,
    isPending,
    isError,
    mutate,
    mutateAsync,
    isSuccess,
    isIdle,
    error,
  } = mutation;
  return {
    data,
    isPending,
    isError,
    mutate,
    mutateAsync,
    isSuccess,
    isIdle,
    error,
  };
};

export const useProcessPropertyDocumentList = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (payload: {
      items: { mediaId?: number; propertyId?: number }[];
    }) => processPropertyDocumentList(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['propertyDocument'] });
      queryClient.invalidateQueries({ queryKey: ['propertyDetails'] });
    },
  });
  const {
    data,
    isPending,
    isError,
    mutate,
    mutateAsync,
    isSuccess,
    isIdle,
    error,
  } = mutation;
  return {
    data,
    isPending,
    isError,
    mutate,
    mutateAsync,
    isSuccess,
    isIdle,
    error,
  };
};

export const useDeletePropertyDocument = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (documentId?: number) => deletePropertyDocument(documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['propertyDocument'] });
      queryClient.refetchQueries({ queryKey: ['propertyDetails'] });
      queryClient.refetchQueries({ queryKey: ['reportListing'] });
      queryClient.refetchQueries({ queryKey: ['clientListing'] });
      queryClient.refetchQueries({ queryKey: ['clientReports'] });
    },
  });
  const { data, isPending, isError, mutate, isSuccess, isIdle, error } =
    mutation;
  return { data, isPending, isError, mutate, isSuccess, isIdle, error };
};

export const useGetPropertySWOT = (propertyId?: number) => {
  const query = useQuery({
    queryKey: ['propertySWOT', propertyId],
    queryFn: () => getPropertySWOT(propertyId),
    enabled: !!propertyId,
  });
  const { data, isPending, isError, isSuccess, error, refetch } = query;
  return { data, isPending, isError, isSuccess, error, refetch };
};

export const useGeneratePropertySWOT = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (payload: {
      propertyId?: number;
      instructions?: string;
      existingSwotData?: {
        strengths?: string[];
        weaknesses?: string[];
        opportunities?: string[];
        threats?: string[];
      };
    }) => generatePropertySWOT(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['propertySWOT'] });
    },
  });
  const {
    data,
    isPending,
    isError,
    mutate,
    mutateAsync,
    isSuccess,
    isIdle,
    error,
  } = mutation;
  return {
    data,
    isPending,
    isError,
    mutate,
    mutateAsync,
    isSuccess,
    isIdle,
    error,
  };
};

export const useUpdatePropertySWOT = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (payload: {
      id?: number;
      strengths?: string[];
      weaknesses?: string[];
      opportunities?: string[];
      threats?: string[];
    }) => updatePropertySWOT(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['propertySWOT'] });
    },
  });
  const {
    data,
    isPending,
    isError,
    mutate,
    mutateAsync,
    isSuccess,
    isIdle,
    error,
  } = mutation;
  return {
    data,
    isPending,
    isError,
    mutate,
    mutateAsync,
    isSuccess,
    isIdle,
    error,
  };
};

export const useGetCustomFleidListing = (
  payload: { search?: string; page?: number; size?: number },
  options?: { enabled?: boolean },
) => {
  const query = useQuery({
    queryKey: ['customFieldListing', payload],
    queryFn: () => getCustomFieldListing(payload),
    enabled: options?.enabled ?? true,
  });
  const { data, isPending, isError, isSuccess, error } = query;
  return { data, isPending, isError, isSuccess, error };
};

export const useGetCustomFieldListing = useGetCustomFleidListing;

export const useDeleteCustomField = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (customFieldId?: number) => deleteCustomField(customFieldId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customFieldListing'] });
    },
  });
  const {
    data,
    isPending,
    isError,
    mutate,
    mutateAsync,
    isSuccess,
    isIdle,
    error,
  } = mutation;
  return {
    data,
    isPending,
    isError,
    mutate,
    mutateAsync,
    isSuccess,
    isIdle,
    error,
  };
};

export const useAddCustomField = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (payload: {
      keyName: string;
      section?: PropertyViewSectionEnum;
    }) => addCustomField(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customFieldListing'] });
    },
  });
  const {
    data,
    isPending,
    isError,
    mutate,
    mutateAsync,
    isSuccess,
    isIdle,
    error,
  } = mutation;
  return {
    data,
    isPending,
    isError,
    mutate,
    mutateAsync,
    isSuccess,
    isIdle,
    error,
  };
};

const FILTER_PAGE_SIZE = 20;

export const useInfinitePropertyTypes = (search: string) =>
  useInfiniteQuery({
    queryKey: ['propertyTypes', search],
    queryFn: ({ pageParam }) =>
      getPropertyTypes({
        search,
        page: pageParam as number,
        size: FILTER_PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) =>
      allPages.flatMap((p) => p.data).length < lastPage.total
        ? allPages.length + 1
        : undefined,
  });

export const useInfiniteLocations = (search: string) =>
  useInfiniteQuery({
    queryKey: ['propertyLocations', search],
    queryFn: ({ pageParam }) =>
      getLocations({
        search,
        page: pageParam as number,
        size: FILTER_PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) =>
      allPages.flatMap((p) => p.data).length < lastPage.total
        ? allPages.length + 1
        : undefined,
  });

export const useInfiniteComparablePropertyTypes = (search: string) =>
  useInfiniteQuery({
    queryKey: ['comparablePropertyTypes', search],
    queryFn: ({ pageParam }) =>
      getComparablePropertyTypes({
        search,
        page: pageParam as number,
        size: FILTER_PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) =>
      allPages.flatMap((p) => p.data).length < lastPage.total
        ? allPages.length + 1
        : undefined,
  });
