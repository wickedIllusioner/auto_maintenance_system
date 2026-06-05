import { axiosAuth } from '@/api/api.interceptors';

export interface IUser {
  id: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'MANAGER' | 'OPERATOR' | 'DRIVER';
}

export const UserService = {
  async getAll() {
    const response = await axiosAuth.get<IUser[]>('/users');
    return response.data;
  },
};