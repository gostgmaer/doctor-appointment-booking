import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';
import * as Joi from 'joi';
import { AuthIntegrationModule } from './modules/auth-integration/auth-integration.module';
import { DoctorProfileModule } from './modules/doctor-profile/doctor-profile.module';
import { AppointmentModule } from './modules/appointment/appointment.module';
import { ScheduleModule } from './modules/schedule/schedule.module';
import { PatientModule } from './modules/patient/patient.module';
import { PrescriptionModule } from './modules/prescription/prescription.module';
import configuration from './config/configuration';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validationSchema: Joi.object({
        PORT: Joi.number().default(3800),
        API_PREFIX: Joi.string().default('api/v1'),
        MONGODB_URI: Joi.string().required(),
        FRONTEND_URL: Joi.string().uri().default('http://localhost:3001'),
        AUTH_JWT_SECRET: Joi.string().min(16).required(),
        AUTH_JWT_ISSUER: Joi.string().allow('').optional(),
        AUTH_SERVICE_URL: Joi.string().uri().required(),
        FILE_UPLOAD_SERVICE_URL: Joi.string().uri().required(),
        CORS_ORIGINS: Joi.string().default('http://localhost:3000'),
        ENABLE_SWAGGER: Joi.boolean().truthy('true').falsy('false').default(true),
      }),
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('mongoUri', { infer: true }),
      }),
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 120,
      },
    ]),
    AuthIntegrationModule,
    DoctorProfileModule,
    ScheduleModule,
    PatientModule,
    AppointmentModule,
    PrescriptionModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}