export type AuthUser = {
  id?: string;
  userId?: string;
  email: string;
  role: string;
  roles: string[];
  permissions: string[];
  firstName?: string;
  lastName?: string;
  displayName?: string;
  phone?: string;
  tenantId?: string;
  sessionId?: string;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  accessExpiresIn?: number;
  refreshExpiresIn?: number;
};

export type DoctorProfile = {
  doctorId: string;
  email?: string;
  fullName: string;
  specialization: string;
  clinicName: string;
  clinicAddress: string;
  city: string;
  phone: string;
  whatsappNumber?: string;
  about?: string;
  consultationFee?: number;
  timezone: string;
  bookingEnabled: boolean;
  dailyAppointmentLimit?: number;
  bookingLink?: string;
};

export type AvailabilityWindow = {
  startTime: string;
  endTime: string;
};

export type WeeklyAvailability = {
  dayOfWeek: number;
  isActive: boolean;
  windows: AvailabilityWindow[];
};

export type Schedule = {
  doctorId: string;
  timezone: string;
  slotDurationMinutes: number;
  bufferMinutes: number;
  advanceBookingDays: number;
  dailyAppointmentLimit?: number;
  weeklyAvailability: WeeklyAvailability[];
  blockedDates: string[];
};

export type Appointment = {
  _id: string;
  doctorId: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  appointmentDate: string;
  appointmentStartTime: string;
  appointmentEndTime: string;
  appointmentAt: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  tokenNumber: number;
  reason: string;
  notes: string;
  confirmedAt?: string;
  cancelledAt?: string;
  createdAt: string;
};

export type AppointmentSummary = {
  todayAppointments: number;
  pending: number;
  confirmed: number;
  cancelled: number;
};

export type Patient = {
  _id: string;
  doctorId: string;
  name: string;
  phone: string;
  email?: string;
  notes: string;
  appointmentsCount: number;
  lastAppointmentAt?: string;
  createdAt: string;
};

export type Prescription = {
  _id: string;
  doctorId: string;
  appointmentId?: string;
  patientId?: string;
  title: string;
  notes: string;
  fileUrl: string;
  fileId?: string;
  filename: string;
  uploadedBy: string;
  createdAt: string;
};

export type AvailableSlotsResponse = {
  doctor: DoctorProfile;
  schedule: Schedule;
  date: string;
  availableSlots: string[];
  totalSlots: number;
  remainingSlots: number;
  queueStatus: QueueStatus;
};

export type QueueStatus = {
  date: string;
  lastTokenNumber: number;
  currentlyServingToken: number;
};

export type PagedResponse<T> = {
  items: T[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};