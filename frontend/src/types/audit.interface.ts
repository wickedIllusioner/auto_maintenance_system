export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'STATUS_CHANGE';

export interface IAuditLog {
  id: string;
  
  action?: string;
  oldStatus?: string;
  newStatus?: string;
  
  changedAt: string; 
  
  changedBy?: { 
    fullName: string;
    email: string;
    role: string;
  };
  
  task?: {
    scheduledDate: string | null;
    plan: {
      name: string;
      vehicle: {
        licensePlate: string;
      };
    };
  };
}