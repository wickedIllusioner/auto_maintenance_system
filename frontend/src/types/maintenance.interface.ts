export type IntervalType = 'MILEAGE' | 'TIME';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface IMaintenancePlan {
  id: string;
  name: string;
  description?: string;
  intervalType: IntervalType;
  intervalValue: number;
  priority: Priority;
  estimatedCost?: number;
  isRecurring: boolean;
  vehicleId: string;
  vehicle?: {
    brand: string;
    model: string;
    licensePlate: string;
  };
}

export interface ICreatePlanData {
  name: string;
  description?: string;
  intervalType: IntervalType;
  intervalValue: number;
  priority: Priority;
  estimatedCost?: number;
  isRecurring?: boolean;
  vehicleId: string;
}