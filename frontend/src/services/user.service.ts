import { axiosAuth } from '@/api/api.interceptors';
import { IUser, ICreateUserData, Role } from '@/types/user.interface';

export const UserService = {
  async getAll() {
    const response = await axiosAuth.get<IUser[]>('/users');
    return response.data;
  },

  async getPending() {
    const response = await axiosAuth.get<IUser[]>('/users/pending');
    return response.data;
  },

  async create(data: ICreateUserData) {
    const response = await axiosAuth.post<IUser>('/users', data);
    return response.data;
  },

  async approve(id: string) {
    const response = await axiosAuth.patch<{ message: string }>(`/users/${id}/approve`);
    return response.data;
  },

  async changeRole(id: string, role: Role) {
    const response = await axiosAuth.patch<{ message: string }>(`/users/${id}/role`, { role });
    return response.data;
  },

  async resetPassword(id: string, newPassword: string) {
    const response = await axiosAuth.patch<{ message: string }>(`/users/${id}/password-reset`, { newPassword });
    return response.data;
  },

  async delete(id: string) {
    const response = await axiosAuth.delete<{ message: string }>(`/users/${id}`);
    return response.data;
  },
};