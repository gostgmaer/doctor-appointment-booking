import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PrescriptionDocument = HydratedDocument<Prescription>;

@Schema({ timestamps: true, collection: 'prescriptions' })
export class Prescription {
  @Prop({ required: true, index: true })
  doctorId!: string;

  @Prop()
  appointmentId?: string;

  @Prop()
  patientId?: string;

  @Prop({ required: true })
  title!: string;

  @Prop({ default: '' })
  notes!: string;

  @Prop({ required: true })
  fileUrl!: string;

  @Prop()
  fileId?: string;

  @Prop({ required: true })
  filename!: string;

  @Prop({ required: true })
  uploadedBy!: string;
}

export const PrescriptionSchema = SchemaFactory.createForClass(Prescription);
PrescriptionSchema.index({ doctorId: 1, patientId: 1, createdAt: -1 });