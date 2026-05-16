import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ScheduleDocument = HydratedDocument<Schedule>;

@Schema({ _id: false })
export class AvailabilityWindow {
  @Prop({ required: true })
  startTime!: string;

  @Prop({ required: true })
  endTime!: string;
}

export const AvailabilityWindowSchema = SchemaFactory.createForClass(AvailabilityWindow);

@Schema({ _id: false })
export class WeeklyAvailability {
  @Prop({ required: true, min: 0, max: 6 })
  dayOfWeek!: number;

  @Prop({ default: true })
  isActive!: boolean;

  @Prop({ type: [AvailabilityWindowSchema], default: [] })
  windows!: AvailabilityWindow[];
}

export const WeeklyAvailabilitySchema = SchemaFactory.createForClass(WeeklyAvailability);

@Schema({ timestamps: true, collection: 'schedules' })
export class Schedule {
  @Prop({ required: true, index: true, unique: true })
  doctorId!: string;

  @Prop({ default: 'Asia/Kolkata' })
  timezone!: string;

  @Prop({ default: 30 })
  slotDurationMinutes!: number;

  @Prop({ default: 0 })
  bufferMinutes!: number;

  @Prop({ default: 30 })
  advanceBookingDays!: number;

  @Prop()
  dailyAppointmentLimit?: number;

  @Prop({ type: [WeeklyAvailabilitySchema], default: [] })
  weeklyAvailability!: WeeklyAvailability[];

  @Prop({ type: [String], default: [] })
  blockedDates!: string[];
}

export const ScheduleSchema = SchemaFactory.createForClass(Schedule);