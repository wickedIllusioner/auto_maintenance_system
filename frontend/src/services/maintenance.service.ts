import { axiosAuth } from '@/api/api.interceptors';
import { IMaintenancePlan, ICreatePlanData } from '@/types/maintenance.interface';

export const MaintenanceService = {
  async getAll() {
    const response = await axiosAuth.get<IMaintenancePlan[]>('/maintenance');
    return response.data;
  },

  async create(data: ICreatePlanData) {
    const response = await axiosAuth.post<IMaintenancePlan>('/maintenance', data);
    return response.data;
  },
};