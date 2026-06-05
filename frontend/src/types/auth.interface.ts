export interface ILoginData {
  email: string;
  password: string;
}

export interface IRegisterData {
  fullName: string;
  email: string;
  password: string;
}

export interface IAuthResponse {
  id: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'MANAGER' | 'OPERATOR' | 'DRIVER';
}