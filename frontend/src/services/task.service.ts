import { axiosAuth } from '@/api/api.interceptors';
import { IMaintenanceTask, TaskStatus } from '@/types/task.interface';

export const TaskService = {
  // Получить список задач
  async getAll() {
    const response = await axiosAuth.get<IMaintenanceTask[]>('/tasks');
    return response.data;
  },

  // Взять в работу (сменить статус)
  async updateStatus(id: string, status: TaskStatus) {
    const response = await axiosAuth.put(`/tasks/${id}/status`, { status });
    return response.data;
  },

  // Завершить задачу с оформлением заказ-наряда
  async complete(id: string, data: { totalCost: number; notes?: string }) {
    const response = await axiosAuth.post(`/tasks/${id}/complete`, data);
    return response.data;
  },
};