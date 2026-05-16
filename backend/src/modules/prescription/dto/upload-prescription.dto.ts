import { IsMongoId, IsOptional, IsString, MaxLength } from 'class-validator';

export class UploadPrescriptionDto {
  @IsOptional()
  @IsMongoId()
  appointmentId?: string;

  @IsOptional()
  @IsMongoId()
  patientId?: string;

  @IsString()
  @MaxLength(120)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(800)
  notes?: string;
}