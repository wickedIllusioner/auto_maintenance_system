export interface ICompletedTasksReport {
  startDate: string;
  endDate: string;
  completedTasks: number;
}

export interface IProblematicVehicle {
  vehicleId: string;
  licensePlate: string;
  overdueCount: number;
}