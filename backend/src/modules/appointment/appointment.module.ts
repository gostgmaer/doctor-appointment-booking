import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DoctorProfileModule } from '../doctor-profile/doctor-profile.module';
import { PatientModule } from '../patient/patient.module';
import { ScheduleModule } from '../schedule/schedule.module';
import { AppointmentController } from './appointment.controller';
import { AppointmentService } from './appointment.service';
import { NotificationGateway } from './notification.gateway';
import { Appointment, AppointmentSchema } from './appointment.schema';
import { BookingCounter, BookingCounterSchema } from './booking-counter.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Appointment.name, schema: AppointmentSchema },
      { name: BookingCounter.name, schema: BookingCounterSchema },
    ]),
    DoctorProfileModule,
    ScheduleModule,
    PatientModule,
  ],
  controllers: [AppointmentController],
  providers: [AppointmentService, NotificationGateway],
  exports: [AppointmentService, MongooseModule],
})
export class AppointmentModule {}