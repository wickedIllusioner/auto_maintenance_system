import { axiosAuth, axiosClassic } from "@/api/api.interceptors";
import type {
  IAuthResponse,
  ILoginData,
  IRegisterData,
} from "@/types/auth.interface";

class AuthService {
  async login(data: ILoginData) {
    const response = await axiosClassic.post<IAuthResponse>(
      "/auth/login",
      data,
    );
    return response.data;
  }

  async register(data: IRegisterData) {
    const response = await axiosClassic.post<any>("/auth/register", data);
    return response.data;
  }

  async getNewTokens() {
    const response = await axiosClassic.post<{message: string}>('/auth/refresh');
    return response.data;
  }

  async logout() {
    const response = await axiosAuth.post<{message: string}>('/auth/logout');
    return response.data;
  }

  async getProfile() {
    const response = await axiosAuth.get<IAuthResponse>('/auth/me');
    return response.data;
  }
}

export const authService = new AuthService();
