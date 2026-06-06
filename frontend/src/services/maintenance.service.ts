import { axiosAuth } from "@/api/api.interceptors";
import {
  IMaintenancePlan,
  ICreatePlanData,
} from "@/types/maintenance.interface";

export interface IPaginatedPlans {
  data: IMaintenancePlan[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const MaintenanceService = {
  async getAll(page: number = 1, limit: number = 10, search: string = "") {
    const response = await axiosAuth.get<IPaginatedPlans>("/maintenance", {
      params: { page, limit, search },
    });
    return response.data;
  },

  async create(data: ICreatePlanData) {
    const response = await axiosAuth.post<IMaintenancePlan>(
      "/maintenance",
      data,
    );
    return response.data;
  },
};
