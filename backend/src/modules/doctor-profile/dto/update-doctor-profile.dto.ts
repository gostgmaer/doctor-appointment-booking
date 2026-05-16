import { IsBoolean, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateDoctorProfileDto {
  @IsString()
  @MaxLength(120)
  fullName!: string;

  @IsString()
  @MaxLength(120)
  specialization!: string;

  @IsString()
  @MaxLength(160)
  clinicName!: string;

  @IsString()
  @MaxLength(240)
  clinicAddress!: string;

  @IsString()
  @MaxLength(80)
  city!: string;

  @IsString()
  @MaxLength(30)
  phone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  whatsappNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1200)
  about?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  consultationFee?: number;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  timezone?: string;

  @IsOptional()
  @IsBoolean()
  bookingEnabled?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  dailyAppointmentLimit?: number;
}