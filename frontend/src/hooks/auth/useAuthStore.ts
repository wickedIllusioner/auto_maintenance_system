import { create } from "zustand";
import { IAuthResponse } from "@/types/auth.interface";
import { authService } from "@/services/auth.service";

interface AuthState {
  user: IAuthResponse | null;
  isLoading: boolean;
  setUser: (user: IAuthResponse | null) => void;
  checkAuth: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true, // Изначально грузимся, пока не проверим куки

  setUser: (user) => set({ user, isLoading: false }),

  // Вызывается при первой загрузке приложения
  checkAuth: async () => {
    try {
      const user = await authService.getProfile();
      set({ user, isLoading: false });
    } catch (error) {
      set({ user: null, isLoading: false });
    }
  },

  logout: async () => {
    try {
      await authService.logout();
      set({ user: null });
    } catch (error) {
      console.error("Logout error", error);
    }
  },
}));
