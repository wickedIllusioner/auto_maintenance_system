import { axiosAuth } from '@/api/api.interceptors';
import { IVehicle, ICreateVehicleData, IUpdateVehicleData } from '@/types/vehicle.interface';

export const VehicleService = {
  async getAll() {
    const response = await axiosAuth.get<IVehicle[]>('/vehicles');
    return response.data;
  },

  async getById(id: string) {
    const response = await axiosAuth.get<IVehicle>(`/vehicles/${id}`);
    return response.data;
  },

  async create(data: ICreateVehicleData) {
    const response = await axiosAuth.post<IVehicle>('/vehicles', data);
    return response.data;
  },

  async update(id: string, data: IUpdateVehicleData) {
    const response = await axiosAuth.put<IVehicle>(`/vehicles/${id}`, data);
    return response.data;
  },

  async delete(id: string) {
    const response = await axiosAuth.delete<{ message: string }>(`/vehicles/${id}`);
    return response.data;
  },

  async updateMileage(id: string, mileage: number) {
    const response = await axiosAuth.put<IVehicle>(`/vehicles/${id}/mileage`, { mileage });
    return response.data;
  },
};