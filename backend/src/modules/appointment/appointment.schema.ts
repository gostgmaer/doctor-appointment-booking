import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type AppointmentDocument = HydratedDocument<Appointment>;

@Schema({ timestamps: true, collection: 'appointments' })
export class Appointment {
  @Prop({ required: true, index: true })
  doctorId!: string;

  @Prop({ required: true, index: true })
  patientId!: string;

  @Prop({ required: true })
  patientName!: string;

  @Prop({ required: true })
  patientPhone!: string;

  @Prop()
  patientEmail?: string;

  @Prop({ required: true, index: true })
  appointmentDate!: string;

  @Prop({ required: true })
  appointmentStartTime!: string;

  @Prop({ required: true })
  appointmentEndTime!: string;

  @Prop({ required: true })
  appointmentAt!: Date;

  @Prop({ required: true, enum: ['pending', 'confirmed', 'cancelled'], default: 'pending', index: true })
  status!: 'pending' | 'confirmed' | 'cancelled';

  @Prop({ required: true })
  tokenNumber!: number;

  @Prop({ default: '' })
  reason!: string;

  @Prop({ default: '' })
  notes!: string;

  @Prop({ enum: ['public', 'dashboard'], default: 'public' })
  source!: 'public' | 'dashboard';

  @Prop()
  confirmedAt?: Date;

  @Prop()
  cancelledAt?: Date;
}

export const AppointmentSchema = SchemaFactory.createForClass(Appointment);
AppointmentSchema.index({ doctorId: 1, appointmentDate: 1 });
AppointmentSchema.index(
  { doctorId: 1, appointmentDate: 1, appointmentStartTime: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['pending', 'confirmed'] },
    },
  },
);