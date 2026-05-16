import {
  Appointment,
  AppointmentSummary,
  AuthTokens,
  AuthUser,
  AvailableSlotsResponse,
  DoctorProfile,
  Patient,
  Prescription,
  Schedule,
} from '../types';
import { authServiceUrl, bookingApiUrl } from './config';

type Envelope<T> = {
  success: boolean;
  data?: T;
  message?: string;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  errors?: string[];
};

function decodeAccessToken(token: string) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const roles = payload.roles ?? (payload.role ? [payload.role] : []);
    return {
      role: payload.role ?? roles[0] ?? 'doctor',
      roles,
      permissions: payload.permissions ?? [],
      userId: payload.sub,
      email: payload.email,
      tenantId: payload.tenantId,
      sessionId: payload.sessionId,
    };
  } catch {
    return {
      role: 'doctor',
      roles: ['doctor'],
      permissions: [],
      userId: '',
      email: '',
      tenantId: undefined,
      sessionId: undefined,
    };
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<{ data: T; meta?: Envelope<T>['meta'] }> {
  const headers = new Headers(init?.headers ?? {});
  if (!(init?.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...init,
    headers,
  });

  const payload = (await response.json().catch(() => ({}))) as Envelope<T> | T;
  const envelope = (payload as Envelope<T>)?.success !== undefined ? (payload as Envelope<T>) : null;
  const success = envelope ? envelope.success : response.ok;

  if (!response.ok || !success) {
    const message = envelope?.message ?? 'Request failed';
    throw new Error(message);
  }

  return {
    data: envelope?.data ?? (payload as T),
    meta: envelope?.meta,
  };
}

function authHeader(accessToken: string) {
  return { Authorization: `Bearer ${accessToken}` };
}

export async function loginDoctor(email: string, password: string) {
  const { data } = await request<AuthTokens & { user?: Partial<AuthUser> }>(`${authServiceUrl}/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  return data;
}

export async function registerDoctor(input: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
}) {
  const { data } = await request<{ publicId: string; email: string }>(`${authServiceUrl}/auth/register`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data;
}

export async function refreshAccessToken(refreshToken: string) {
  const { data } = await request<{ accessToken: string; accessExpiresIn?: number }>(`${authServiceUrl}/auth/refresh`, {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });
  return data;
}

export async function getCurrentUser(accessToken: string): Promise<AuthUser> {
  const { data } = await request<Record<string, unknown>>(`${authServiceUrl}/auth/me`, {
    headers: authHeader(accessToken),
  });

  const decoded = decodeAccessToken(accessToken);

  return {
    id: typeof data.id === 'string' ? data.id : decoded.userId,
    userId: decoded.userId,
    email: typeof data.email === 'string' ? data.email : decoded.email,
    role: typeof data.role === 'string' ? data.role : decoded.role,
    roles: Array.isArray(data.roles) ? (data.roles as string[]) : decoded.roles,
    permissions: decoded.permissions,
    firstName: typeof data.firstName === 'string' ? data.firstName : undefined,
    lastName: typeof data.lastName === 'string' ? data.lastName : undefined,
    displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
    phone: typeof data.phone === 'string' ? data.phone : undefined,
    tenantId: typeof data.tenantId === 'string' ? data.tenantId : decoded.tenantId,
    sessionId: typeof data.sessionId === 'string' ? data.sessionId : decoded.sessionId,
  };
}

export async function getMyDoctorProfile(accessToken: string) {
  const { data } = await request<DoctorProfile>(`${bookingApiUrl}/doctor-profile/me`, {
    headers: authHeader(accessToken),
  });
  return data;
}

export async function updateMyDoctorProfile(accessToken: string, input: Partial<DoctorProfile>) {
  const { data } = await request<DoctorProfile>(`${bookingApiUrl}/doctor-profile/me`, {
    method: 'PUT',
    headers: authHeader(accessToken),
    body: JSON.stringify({
      fullName: input.fullName,
      specialization: input.specialization,
      clinicName: input.clinicName,
      clinicAddress: input.clinicAddress,
      city: input.city,
      phone: input.phone,
      whatsappNumber: input.whatsappNumber,
      about: input.about,
      consultationFee: input.consultationFee,
      timezone: input.timezone,
      bookingEnabled: input.bookingEnabled,
      dailyAppointmentLimit: input.dailyAppointmentLimit,
    }),
  });
  return data;
}

export async function getPublicDoctorProfile(doctorId: string) {
  const { data } = await request<DoctorProfile>(`${bookingApiUrl}/doctor-profile/public/${doctorId}`);
  return data;
}

export async function getSchedule(accessToken: string) {
  const { data } = await request<Schedule>(`${bookingApiUrl}/schedule/me`, {
    headers: authHeader(accessToken),
  });
  return data;
}

export async function updateSchedule(accessToken: string, input: Partial<Schedule>) {
  const { data } = await request<Schedule>(`${bookingApiUrl}/schedule/me`, {
    method: 'PUT',
    headers: authHeader(accessToken),
    body: JSON.stringify({
      timezone: input.timezone,
      slotDurationMinutes: input.slotDurationMinutes,
      bufferMinutes: input.bufferMinutes,
      advanceBookingDays: input.advanceBookingDays,
      dailyAppointmentLimit: input.dailyAppointmentLimit,
      weeklyAvailability: input.weeklyAvailability,
      blockedDates: input.blockedDates,
    }),
  });
  return data;
}

export async function getAvailableSlots(doctorId: string, date: string) {
  const { data } = await request<AvailableSlotsResponse>(
    `${bookingApiUrl}/appointments/public/${doctorId}/slots?date=${encodeURIComponent(date)}`,
  );
  return data;
}

export async function bookAppointment(
  doctorId: string,
  input: { patientName: string; patientPhone: string; patientEmail?: string; date: string; slotTime: string; reason?: string },
) {
  const { data } = await request<{ appointment: Appointment; bookingLink: string }>(
    `${bookingApiUrl}/appointments/public/${doctorId}/book`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
  return data;
}

export async function getDashboardSummary(accessToken: string) {
  const { data } = await request<AppointmentSummary>(`${bookingApiUrl}/appointments/dashboard-summary`, {
    headers: authHeader(accessToken),
  });
  return data;
}

export async function callNextPatient(accessToken: string, date: string) {
  const { data } = await request<{ date: string; currentlyServingToken: number; lastTokenNumber: number }>(
    `${bookingApiUrl}/appointments/call-next`,
    {
      method: 'POST',
      headers: authHeader(accessToken),
      body: JSON.stringify({ date }),
    },
  );
  return data;
}

export async function getAppointments(accessToken: string, query: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, String(value));
  });
  const { data, meta } = await request<Appointment[]>(`${bookingApiUrl}/appointments?${search.toString()}`, {
    headers: authHeader(accessToken),
  });
  return { data, meta };
}

export async function updateAppointmentStatus(accessToken: string, appointmentId: string, status: string) {
  const { data } = await request<Appointment>(`${bookingApiUrl}/appointments/${appointmentId}/status`, {
    method: 'PATCH',
    headers: authHeader(accessToken),
    body: JSON.stringify({ status }),
  });
  return data;
}

export async function getPatients(accessToken: string, searchText = '') {
  const search = new URLSearchParams();
  if (searchText) search.set('search', searchText);
  const { data, meta } = await request<Patient[]>(`${bookingApiUrl}/patients?${search.toString()}`, {
    headers: authHeader(accessToken),
  });
  return { data, meta };
}

export async function getPrescriptions(accessToken: string) {
  const { data } = await request<Prescription[]>(`${bookingApiUrl}/prescriptions`, {
    headers: authHeader(accessToken),
  });
  return data;
}

export async function uploadPrescription(
  accessToken: string,
  file: File,
  input: { title: string; notes?: string; appointmentId?: string; patientId?: string },
) {
  const body = new FormData();
  body.append('file', file);
  body.append('title', input.title);
  if (input.notes) body.append('notes', input.notes);
  if (input.appointmentId) body.append('appointmentId', input.appointmentId);
  if (input.patientId) body.append('patientId', input.patientId);

  const { data } = await request<Prescription>(`${bookingApiUrl}/prescriptions/upload`, {
    method: 'POST',
    headers: authHeader(accessToken),
    body,
  });
  return data;
}