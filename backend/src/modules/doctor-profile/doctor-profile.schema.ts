import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type DoctorProfileDocument = HydratedDocument<DoctorProfile>;

@Schema({ timestamps: true, collection: 'doctor_profiles' })
export class DoctorProfile {
  @Prop({ required: true, index: true, unique: true })
  doctorId!: string;

  @Prop({ required: true })
  email!: string;

  @Prop({ required: true })
  fullName!: string;

  @Prop({ required: true })
  specialization!: string;

  @Prop({ required: true })
  clinicName!: string;

  @Prop({ required: true })
  clinicAddress!: string;

  @Prop({ required: true })
  city!: string;

  @Prop({ required: true })
  phone!: string;

  @Prop()
  whatsappNumber?: string;

  @Prop({ default: '' })
  about!: string;

  @Prop({ default: 0 })
  consultationFee!: number;

  @Prop({ default: 'Asia/Kolkata' })
  timezone!: string;

  @Prop({ default: true })
  bookingEnabled!: boolean;

  @Prop()
  dailyAppointmentLimit?: number;
}

export const DoctorProfileSchema = SchemaFactory.createForClass(DoctorProfile);