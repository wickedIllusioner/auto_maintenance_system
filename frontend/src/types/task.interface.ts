export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'OVERDUE';

export interface IMaintenanceTask {
  id: string;
  status: TaskStatus;
  scheduledDate?: string; 
  scheduledMileage?: number;
  completedAt?: string;
  plan: {
    name: string;
    vehicle: {
      brand: string;
      model: string;
      licensePlate: string;
    };
  };
  workOrder?: {
    id: string;
    number: string;
    totalCost: number;
  };
}