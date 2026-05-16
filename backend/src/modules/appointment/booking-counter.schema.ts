import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type BookingCounterDocument = HydratedDocument<BookingCounter>;

@Schema({ timestamps: true, collection: 'booking_counters' })
export class BookingCounter {
  @Prop({ required: true, index: true })
  doctorId!: string;

  @Prop({ required: true, index: true })
  appointmentDate!: string;

  @Prop({ default: 0 })
  lastTokenNumber!: number;

  @Prop({ default: 0 })
  currentlyServingToken!: number;
}

export const BookingCounterSchema = SchemaFactory.createForClass(BookingCounter);
BookingCounterSchema.index({ doctorId: 1, appointmentDate: 1 }, { unique: true });