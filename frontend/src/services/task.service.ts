import { axiosAuth } from "@/api/api.interceptors";
import { IMaintenanceTask, TaskStatus } from "@/types/task.interface";

export interface IPaginatedTasks {
  data: IMaintenanceTask[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const TaskService = {
  async getAll(page: number = 1, limit: number = 10, search: string = "") {
    const response = await axiosAuth.get<IPaginatedTasks>("/tasks", {
      params: { page, limit, search },
    });
    return response.data;
  },

  async updateStatus(id: string, status: TaskStatus) {
    const response = await axiosAuth.put(`/tasks/${id}/status`, { status });
    return response.data;
  },

  async complete(id: string, data: { totalCost: number; notes?: string }) {
    const response = await axiosAuth.post(`/tasks/${id}/complete`, data);
    return response.data;
  },
};
