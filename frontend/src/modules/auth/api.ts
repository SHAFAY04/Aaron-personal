import api from "../../utils/axios";
import { LoginCredentials, User } from "./types";

export const loginUser = async (credentials: LoginCredentials) => {
	const response = await api.post("/auth/login", credentials);
	return response;
};

export const getMe = async () => {
	const response: User = await api.get("/auth/get-me");
	return response;
}
