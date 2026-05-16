import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateAppointmentStatusDto {
  @IsString()
  @IsIn(['pending', 'confirmed', 'cancelled'])
  status!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}