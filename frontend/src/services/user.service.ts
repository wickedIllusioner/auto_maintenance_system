import { axiosAuth } from "@/api/api.interceptors";
import { IUser, ICreateUserData, Role } from "@/types/user.interface";

export interface IPaginatedUsers {
  data: IUser[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const UserService = {
  async getAll(
    page: number = 1,
    limit: number = 10,
    search: string = "",
    role: string = "",
  ) {
    const params: any = { page, limit };
    if (search) params.search = search;
    if (role && role !== "ALL") params.role = role;

    const response = await axiosAuth.get<IPaginatedUsers>("/users", { params });
    return response.data;
  },

  async getPending() {
    const response = await axiosAuth.get<IUser[]>("/users/pending");
    return response.data;
  },

  async create(data: ICreateUserData) {
    const response = await axiosAuth.post<IUser>("/users", data);
    return response.data;
  },

  async approve(id: string) {
    const response = await axiosAuth.patch<{ message: string }>(
      `/users/${id}/approve`,
    );
    return response.data;
  },

  async changeRole(id: string, role: Role) {
    const response = await axiosAuth.patch<{ message: string }>(
      `/users/${id}/role`,
      { role },
    );
    return response.data;
  },

  async resetPassword(id: string, newPassword: string) {
    const response = await axiosAuth.patch<{ message: string }>(
      `/users/${id}/password-reset`,
      { newPassword },
    );
    return response.data;
  },

  async delete(id: string) {
    const response = await axiosAuth.delete<{ message: string }>(
      `/users/${id}`,
    );
    return response.data;
  },
};
