import { axiosAuth } from '@/api/api.interceptors';
import { ICompletedTasksReport, IProblematicVehicle } from '@/types/report.interface';

export const ReportService = {
  // Получить количество выполненных задач за период
  async getCompletedTasks(startDate: string, endDate: string) {
    const response = await axiosAuth.get<ICompletedTasksReport>('/reports/completed-tasks', {
      params: { startDate, endDate },
    });
    return response.data;
  },

  // Получить проблемные ТС за период
  async getProblematicVehicles(startDate: string, endDate: string) {
    const response = await axiosAuth.get<IProblematicVehicle[]>('/reports/problematic-vehicles', {
      params: { startDate, endDate },
    });
    return response.data;
  },
};