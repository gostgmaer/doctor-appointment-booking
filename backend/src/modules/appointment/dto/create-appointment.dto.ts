import { IsEmail, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class CreateAppointmentDto {
  @IsString()
  @MaxLength(120)
  patientName!: string;

  @IsString()
  @MaxLength(30)
  patientPhone!: string;

  @IsOptional()
  @IsEmail()
  patientEmail?: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date!: string;

  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  slotTime!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}