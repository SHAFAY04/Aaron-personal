import axios from 'axios';
import { toast } from 'react-toastify';
import Cookies from "js-cookie";
import { env } from '@/lib/env';

// ===== Base Config =====
const api = axios.create({
	baseURL: env.VITE_API_URL,
	timeout: 100000,
	headers: {
		'Content-Type': 'application/json',
	}
});

api.interceptors.request.use((config) => {
	const token = Cookies.get("accessToken");
	if (token) {
		config.headers.Authorization = `Bearer ${token}`;
	}
	return config;
});

api.interceptors.response.use(
	(response) => response.data,
	(error) => {
		if (error.response) {
			const { status, data } = error.response;
			
			if (data?.message) {
				toast.error(data.message);
			} else if(error?.message){
				toast.error(error.message);
			}
			// else {
			// 	toast.error('Something went wrong!');
			// }
		// } else if (error.request) {
		// 	toast.error('Network error. Please check your internet.');
		// } else {
		// 	toast.error('Unexpected error occurred.');
		}

		return Promise.reject(error);
	}
);

export default api;
