
import axios from "axios";

const TOKEN_KEY = "access_token";
const REFRESH_KEY = "refresh_token";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// ส่ง JWT ไปกับทุก Request ที่มี Token
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(TOKEN_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Single in-flight refresh, shared by every request that hit a 401.
let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = sessionStorage.getItem(REFRESH_KEY);

  if (!refreshToken) return null;

  try {
    // Use a bare axios call so this request cannot loop through the interceptor.
    const response = await axios.post<{
      access_token: string;
      refresh_token?: string;
    }>(
      `${import.meta.env.VITE_API_URL}/api/auth/refresh`,
      { refresh_token: refreshToken }
    );

    sessionStorage.setItem(TOKEN_KEY, response.data.access_token);

    if (response.data.refresh_token) {
      sessionStorage.setItem(REFRESH_KEY, response.data.refresh_token);
    }

    return response.data.access_token;
  } catch {
    return null;
  }
}

// จัดการ Token หมดอายุ: ลอง refresh ก่อน ถ้าไม่ได้ → เคลียร์ token และกลับหน้า Login
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const original = error.config as
      | (typeof error.config & { _retried?: boolean })
      | undefined;

    // Don't retry the refresh call itself or an already-retried request.
    const isRefreshCall = original?.url?.includes("/api/auth/refresh");

    if (!original || original._retried || isRefreshCall) {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(REFRESH_KEY);
      window.dispatchEvent(new Event("auth:unauthorized"));

      return Promise.reject(error);
    }

    original._retried = true;

    refreshing ??= refreshAccessToken().finally(() => {
      refreshing = null;
    });

    const newToken = await refreshing;

    if (!newToken) {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(REFRESH_KEY);
      window.dispatchEvent(new Event("auth:unauthorized"));

      return Promise.reject(error);
    }

    original.headers.Authorization = `Bearer ${newToken}`;

    return api(original);
  }
);

export default api;
