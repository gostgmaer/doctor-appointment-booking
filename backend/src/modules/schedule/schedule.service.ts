import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UpdateScheduleDto } from './dto/update-schedule.dto';
import { Schedule, ScheduleDocument } from './schedule.schema';

@Injectable()
export class ScheduleService {
  constructor(@InjectModel(Schedule.name) private readonly scheduleModel: Model<ScheduleDocument>) {}

  async getOrCreateForDoctor(doctorId: string) {
    return this.scheduleModel.findOneAndUpdate(
      { doctorId },
      {
        $setOnInsert: {
          doctorId,
          timezone: 'Asia/Kolkata',
          slotDurationMinutes: 30,
          bufferMinutes: 0,
          advanceBookingDays: 30,
          weeklyAvailability: [],
          blockedDates: [],
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }

  async updateForDoctor(doctorId: string, dto: UpdateScheduleDto) {
    return this.scheduleModel.findOneAndUpdate(
      { doctorId },
      {
        $set: {
          ...dto,
          doctorId,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }

  async getAvailableTemplateSlots(doctorId: string, date: string) {
    const schedule = await this.getOrCreateForDoctor(doctorId);
    this.assertValidDate(date);

    if (schedule.blockedDates.includes(date)) {
      return { schedule, slots: [] as string[] };
    }

    const requestedDate = new Date(`${date}T00:00:00`);
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const maxDate = new Date(todayStart);
    maxDate.setDate(maxDate.getDate() + schedule.advanceBookingDays);

    if (requestedDate < todayStart || requestedDate > maxDate) {
      return { schedule, slots: [] as string[] };
    }

    const dayOfWeek = requestedDate.getDay();
    const dayConfig = schedule.weeklyAvailability.filter(
      (entry) => entry.dayOfWeek === dayOfWeek && entry.isActive,
    );

    const slots = dayConfig.flatMap((entry) =>
      entry.windows.flatMap((window) =>
        this.generateSlots(window.startTime, window.endTime, schedule.slotDurationMinutes, schedule.bufferMinutes),
      ),
    );

    return {
      schedule,
      slots: Array.from(new Set(slots)).sort(),
    };
  }

  addMinutes(time: string, deltaMinutes: number) {
    const total = this.toMinutes(time) + deltaMinutes;
    const hours = Math.floor(total / 60)
      .toString()
      .padStart(2, '0');
    const minutes = (total % 60).toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  private generateSlots(startTime: string, endTime: string, slotDurationMinutes: number, bufferMinutes: number) {
    const slots: string[] = [];
    let cursor = this.toMinutes(startTime);
    const end = this.toMinutes(endTime);
    while (cursor + slotDurationMinutes <= end) {
      const hours = Math.floor(cursor / 60)
        .toString()
        .padStart(2, '0');
      const minutes = (cursor % 60).toString().padStart(2, '0');
      slots.push(`${hours}:${minutes}`);
      cursor += slotDurationMinutes + bufferMinutes;
    }
    return slots;
  }

  private toMinutes(time: string) {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  private assertValidDate(date: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new BadRequestException('Date must be in YYYY-MM-DD format');
    }
  }
}