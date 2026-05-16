import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';

const ADMIN_ROLES = new Set(['admin', 'super_admin']);

export function isPlatformAdmin(user: AuthenticatedUser): boolean {
  return [user.role, ...(user.roles ?? [])].some((role) => ADMIN_ROLES.has(role));
}

export function resolveDoctorScope(user: AuthenticatedUser, requestedDoctorId?: string): string {
  if (requestedDoctorId && isPlatformAdmin(user)) {
    return requestedDoctorId;
  }
  return user.doctorId;
}