import { axiosAuth } from "@/api/api.interceptors";
import {
  IVehicle,
  ICreateVehicleData,
  IUpdateVehicleData,
} from "@/types/vehicle.interface";

export interface IPaginatedVehicles {
  data: IVehicle[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const VehicleService = {
  async getAll(page: number = 1, limit: number = 10, search: string = "") {
    const response = await axiosAuth.get<IPaginatedVehicles>("/vehicles", {
      params: { page, limit, search },
    });
    return response.data;
  },

  async getById(id: string) {
    const response = await axiosAuth.get<IVehicle>(`/vehicles/${id}`);
    return response.data;
  },

  async create(data: ICreateVehicleData) {
    const response = await axiosAuth.post<IVehicle>("/vehicles", data);
    return response.data;
  },

  async update(id: string, data: IUpdateVehicleData) {
    const response = await axiosAuth.put<IVehicle>(`/vehicles/${id}`, data);
    return response.data;
  },

  async updateMileage(id: string, mileage: number) {
    const response = await axiosAuth.put<IVehicle>(`/vehicles/${id}/mileage`, {
      mileage,
    });
    return response.data;
  },

  async delete(id: string) {
    const response = await axiosAuth.delete<{ message: string }>(
      `/vehicles/${id}`,
    );
    return response.data;
  },

  async restore(id: string) {
    const response = await axiosAuth.patch<IVehicle>(`/vehicles/${id}/restore`);
    return response.data;
  },
};
