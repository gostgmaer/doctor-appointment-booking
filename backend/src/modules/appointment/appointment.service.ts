import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { DoctorProfileService } from '../doctor-profile/doctor-profile.service';
import { PatientService } from '../patient/patient.service';
import { isPlatformAdmin, resolveDoctorScope } from '../shared/doctor-scope';
import { ScheduleService } from '../schedule/schedule.service';
import { AvailableSlotsDto } from './dto/available-slots.dto';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { ListAppointmentsDto } from './dto/list-appointments.dto';
import { UpdateAppointmentStatusDto } from './dto/update-appointment-status.dto';
import { Appointment, AppointmentDocument } from './appointment.schema';
import { BookingCounter, BookingCounterDocument } from './booking-counter.schema';
import { NotificationGateway } from './notification.gateway';

@Injectable()
export class AppointmentService {
  constructor(
    @InjectModel(Appointment.name) private readonly appointmentModel: Model<AppointmentDocument>,
    @InjectModel(BookingCounter.name) private readonly bookingCounterModel: Model<BookingCounterDocument>,
    private readonly doctorProfileService: DoctorProfileService,
    private readonly scheduleService: ScheduleService,
    private readonly patientService: PatientService,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async getAvailableSlots(doctorId: string, query: AvailableSlotsDto) {
    const publicProfile = await this.doctorProfileService.getPublicProfile(doctorId);
    const { schedule, slots } = await this.scheduleService.getAvailableTemplateSlots(doctorId, query.date);

    const existingAppointments = await this.appointmentModel
      .find({
        doctorId,
        appointmentDate: query.date,
        status: { $in: ['pending', 'confirmed'] },
      })
      .select({ appointmentStartTime: 1, _id: 0 })
      .lean();

    const occupied = new Set(existingAppointments.map((item) => item.appointmentStartTime));
    const availableSlots = slots.filter((slot) => !occupied.has(slot));

    const queueStatus = await this.getQueueStatus(doctorId, query.date);

    return {
      doctor: publicProfile,
      schedule,
      date: query.date,
      availableSlots,
      totalSlots: slots.length,
      remainingSlots: availableSlots.length,
      queueStatus,
    };
  }

  async bookPublicAppointment(doctorId: string, dto: CreateAppointmentDto) {
    const publicProfile = await this.doctorProfileService.getPublicProfile(doctorId);
    if (!publicProfile.bookingEnabled) {
      throw new BadRequestException('Online booking is currently disabled for this doctor');
    }

    const available = await this.getAvailableSlots(doctorId, { date: dto.date });
    if (!available.availableSlots.includes(dto.slotTime)) {
      throw new ConflictException('Selected slot is no longer available');
    }

    const requestedDateTime = new Date(`${dto.date}T${dto.slotTime}:00`);
    if (Number.isNaN(requestedDateTime.getTime()) || requestedDateTime < new Date()) {
      throw new BadRequestException('Appointment must be booked for a future time');
    }

    if (available.schedule.dailyAppointmentLimit) {
      const totalForDay = await this.appointmentModel.countDocuments({
        doctorId,
        appointmentDate: dto.date,
        status: { $in: ['pending', 'confirmed'] },
      });

      if (totalForDay >= available.schedule.dailyAppointmentLimit) {
        throw new ConflictException('Daily appointment limit has been reached');
      }
    }

    const patient = await this.patientService.upsertPatient({
      doctorId,
      name: dto.patientName,
      phone: dto.patientPhone,
      email: dto.patientEmail,
      appointmentAt: requestedDateTime,
    });

    const counter = await this.bookingCounterModel.findOneAndUpdate(
      { doctorId, appointmentDate: dto.date },
      {
        $inc: { lastTokenNumber: 1 },
        $setOnInsert: { doctorId, appointmentDate: dto.date, currentlyServingToken: 0 },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    try {
      const appointment = await this.appointmentModel.create({
        doctorId,
        patientId: patient.id,
        patientName: dto.patientName,
        patientPhone: dto.patientPhone,
        patientEmail: dto.patientEmail,
        appointmentDate: dto.date,
        appointmentStartTime: dto.slotTime,
        appointmentEndTime: this.scheduleService.addMinutes(dto.slotTime, available.schedule.slotDurationMinutes),
        appointmentAt: requestedDateTime,
        status: 'pending',
        tokenNumber: counter.lastTokenNumber,
        reason: dto.reason ?? '',
        notes: '',
        source: 'public',
      });

      await this.patientService.recordAppointment(patient.id, requestedDateTime);

      this.notificationGateway.notifyNewAppointment(doctorId, appointment);
      this.notificationGateway.notifySlotBooked(doctorId, dto.date, dto.slotTime);

      return {
        appointment,
        bookingLink: publicProfile.bookingLink,
      };
    } catch (error: unknown) {
      const maybeMongo = error as { code?: number };
      if (maybeMongo.code === 11000) {
        throw new ConflictException('Selected slot has already been booked');
      }
      throw error;
    }
  }

  async getQueueStatus(doctorId: string, date: string) {
    const counter = await this.bookingCounterModel.findOne({ doctorId, appointmentDate: date }).lean();
    return {
      date,
      lastTokenNumber: counter?.lastTokenNumber ?? 0,
      currentlyServingToken: counter?.currentlyServingToken ?? 0,
    };
  }

  async callNextPatient(user: AuthenticatedUser, date: string, requestedDoctorId?: string) {
    const doctorId = resolveDoctorScope(user, requestedDoctorId);
    
    const counter = await this.bookingCounterModel.findOneAndUpdate(
      { doctorId, appointmentDate: date },
      { $inc: { currentlyServingToken: 1 } },
      { new: true },
    );

    if (!counter) {
      throw new NotFoundException('No queue found for this date');
    }

    this.notificationGateway.notifyQueueUpdate(doctorId, date, counter.currentlyServingToken);

    return {
      date,
      currentlyServingToken: counter.currentlyServingToken,
      lastTokenNumber: counter.lastTokenNumber,
    };
  }

  async listAppointments(user: AuthenticatedUser, query: ListAppointmentsDto) {
    const doctorId = resolveDoctorScope(user, query.doctorId);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const filter: FilterQuery<AppointmentDocument> = { doctorId };
    if (query.date) {
      filter.appointmentDate = query.date;
    }
    if (query.status) {
      filter.status = query.status;
    }
    if (query.search) {
      filter.$or = [
        { patientName: { $regex: query.search, $options: 'i' } },
        { patientPhone: { $regex: query.search, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.appointmentModel
        .find(filter)
        .sort({ appointmentDate: 1, appointmentStartTime: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.appointmentModel.countDocuments(filter),
    ]);

    return {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getDashboardSummary(user: AuthenticatedUser, requestedDoctorId?: string) {
    const doctorId = resolveDoctorScope(user, requestedDoctorId);
    const today = new Date().toISOString().slice(0, 10);

    const [todayAppointments, pending, confirmed, cancelled] = await Promise.all([
      this.appointmentModel.countDocuments({ doctorId, appointmentDate: today, status: { $in: ['pending', 'confirmed'] } }),
      this.appointmentModel.countDocuments({ doctorId, status: 'pending' }),
      this.appointmentModel.countDocuments({ doctorId, status: 'confirmed' }),
      this.appointmentModel.countDocuments({ doctorId, status: 'cancelled' }),
    ]);

    return {
      todayAppointments,
      pending,
      confirmed,
      cancelled,
    };
  }

  async updateStatus(user: AuthenticatedUser, appointmentId: string, dto: UpdateAppointmentStatusDto) {
    const appointment = await this.appointmentModel.findById(appointmentId);
    if (!appointment) {
      throw new NotFoundException('Appointment not found');
    }

    if (appointment.doctorId !== user.doctorId && !isPlatformAdmin(user)) {
      throw new NotFoundException('Appointment not found');
    }

    appointment.status = dto.status as Appointment['status'];
    appointment.notes = dto.notes ?? appointment.notes;

    if (dto.status === 'confirmed') {
      appointment.confirmedAt = new Date();
    }
    if (dto.status === 'cancelled') {
      appointment.cancelledAt = new Date();
    }

    await appointment.save();
    
    this.notificationGateway.notifyStatusUpdate(appointment.doctorId, appointment);
    
    return appointment;
  }
}