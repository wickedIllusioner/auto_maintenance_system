import { axiosAuth } from "@/api/api.interceptors";
import { IAuditLog } from "@/types/audit.interface";

export interface IPaginatedAudit {
  data: IAuditLog[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const AuditService = {
  async getAll(page: number = 1, limit: number = 15, search: string = "") {
    const response = await axiosAuth.get<IPaginatedAudit>("/audit", {
      params: { page, limit, search },
    });
    return response.data;
  },
};
