import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Cookies from "js-cookie";
import { getMe, loginUser } from "./api";
import { LoginCredentials } from "./types";

// user Login
export const useLoginUser = () => {
	const queryClient = useQueryClient();
	const mutation = useMutation({
		mutationFn: (payload: LoginCredentials) => loginUser(payload),
		onSuccess: (data) => {
			queryClient.refetchQueries({queryKey: ["getMe"]});
		},
	});
	const { data, isPending, isError, mutate, isSuccess, isIdle, error } = mutation;
	return { data, isPending, isError, mutate, isSuccess, isIdle, error };
};

export const useGetMe = () => {
	const query = useQuery({
		queryKey: ["getMe"],
		queryFn: async () => {
			const token = Cookies.get("accessToken");
			if (!token) {
				return null;
			}

			return getMe();
		},
		retry: false,
	});
	const { data, isPending, isError, refetch, isSuccess, error } = query;
	return { data, isPending, isError, refetch, isSuccess, error };
}