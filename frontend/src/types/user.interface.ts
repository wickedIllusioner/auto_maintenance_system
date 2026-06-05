export type Role = 'ADMIN' | 'MANAGER' | 'OPERATOR' | 'DRIVER';

export interface IUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  isApproved: boolean;
  createdAt: string;
}

export interface ICreateUserData {
  email: string;
  password?: string;
  fullName: string;
  role: Role;
}