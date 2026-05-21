export interface LoginCredentials {
	email: string;
	password: string;
}

export interface AuthResponse {
  accessToken: string,
  accessTokenExpiry: string,
  refreshToken: string,
  refreshTokenExpiry: string,
  isFirstTimeLogin: boolean
}

export interface User {
  id: number,
  fullname: string,
  email: string,
  isActive: boolean,
  lastActive: string | null,
  roles: string[]
}