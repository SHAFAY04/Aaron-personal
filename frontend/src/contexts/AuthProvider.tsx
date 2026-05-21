import Cookies from "js-cookie";
import { ReactNode, useEffect, useState } from "react";
import {Loader }from "@/components/common";
import { AuthContext } from "./AuthContext";
import { useGetMe } from "@/modules/auth/queries";
import { User } from "@/modules/auth";

export function AuthProvider({ children }: { children: ReactNode }) {
	const hasAccessToken = Boolean(Cookies.get("accessToken"));
	const {
		data: userData,
		isPending: isUserDataLoading,
		isSuccess: isUserDataSuccess,
		isError: isUserDataError,
	} = useGetMe();
	const [user, setUser] = useState<User | null>(null);

	useEffect(() => {
		if (isUserDataSuccess && userData) {
			setUser(userData);
			return;
		}

		if (isUserDataError) {
			setUser(null);
		}

		if (!hasAccessToken) {
			setUser(null);
		}
	}, [hasAccessToken, isUserDataSuccess, isUserDataError, userData]);

	const authLoading = hasAccessToken && isUserDataLoading;
	if (authLoading) return <Loader />;

	const resolvedUser = hasAccessToken ? (isUserDataError ? null : userData ?? user) : null;
	const value = { user: resolvedUser, setUser, loading: authLoading };
	return <AuthContext value={value}>{children}</AuthContext>;
}
