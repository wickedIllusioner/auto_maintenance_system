import { axiosAuth } from '@/api/api.interceptors';
import { IAuditLog } from '@/types/audit.interface';

export const AuditService = {
  async getAll() {
    const response = await axiosAuth.get<IAuditLog[]>('/audit');
    return response.data;
  },
};