import { Request } from 'express';

export interface AuthenticatedUser {
  userId: string;
  doctorId: string;
  email: string;
  role: string;
  roles: string[];
  permissions: string[];
  tenantId?: string;
  sessionId?: string;
}

export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}