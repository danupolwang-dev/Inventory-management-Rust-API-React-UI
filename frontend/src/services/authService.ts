
import api from "./api";
import type {
  RegisterRequest,
  LoginRequest,
  User,
  LoginResponse,
} from "../types/auth";

const TOKEN_KEY = "access_token";
const REFRESH_KEY = "refresh_token";

export async function register(
  data: RegisterRequest
): Promise<User> {
  const response = await api.post<User>(
    "/api/auth/register",
    data
  );

  return response.data;
}

export async function login(
  data: LoginRequest
): Promise<LoginResponse> {
  const response = await api.post<LoginResponse>(
    "/api/auth/login",
    data
  );

  sessionStorage.setItem(
    TOKEN_KEY,
    response.data.access_token
  );

  if (response.data.refresh_token) {
    sessionStorage.setItem(
      REFRESH_KEY,
      response.data.refresh_token
    );
  }

  return response.data;
}

export function logout(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_KEY);
}

export function getToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}
