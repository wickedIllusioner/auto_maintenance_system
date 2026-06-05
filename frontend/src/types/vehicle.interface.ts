export interface IVehicle {
  id: string;
  brand: string;
  model: string;
  licensePlate: string;
  vin: string;
  year: number | null;
  currentMileage: number | null;
  isActive: boolean;
  ownerId: string;
  owner?: {
    id: string;
    fullName: string;
    email: string;
  };
}

export interface ICreateVehicleData {
  brand: string;
  model: string;
  licensePlate: string;
  vin: string;
  year?: number;
  currentMileage?: number;
  ownerId: string;
}

export type IUpdateVehicleData = Partial<ICreateVehicleData>;
