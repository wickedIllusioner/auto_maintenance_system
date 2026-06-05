import axios from "axios";
import { API_URL, getContentType } from "./api.config";
import { authService } from "@/services/auth.service";

const options = {
  baseURL: API_URL,
  headers: getContentType(),
  withCredentials: true,
};

// Публичные запросы
export const axiosClassic = axios.create(options);

// Защищенные запросы (автообновление токенов)
export const axiosAuth = axios.create(options);

axiosAuth.interceptors.response.use(
  (config) => config,
  async (error) => {
    const originalRequest = error.config;

    // 401
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._isRetry
    ) {
      originalRequest._isRetry = true;
      try {
        await authService.getNewTokens();
        return axiosAuth.request(originalRequest);
      } catch (e) {
        // Only redirect to login if we're not already on login page
        if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
          window.location.href = "/login";
        }
      }
    }
    throw error;
  },
);
