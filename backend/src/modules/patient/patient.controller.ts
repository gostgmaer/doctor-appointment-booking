import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { resolveDoctorScope } from '../shared/doctor-scope';
import { ListPatientsDto } from './dto/list-patients.dto';
import { PatientService } from './patient.service';

@Controller('patients')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('doctor', 'admin', 'super_admin')
export class PatientController {
  constructor(private readonly patientService: PatientService) {}

  @Get()
  async listPatients(@CurrentUser() user: AuthenticatedUser, @Query() query: ListPatientsDto) {
    const doctorId = resolveDoctorScope(user, query.doctorId);
    const result = await this.patientService.listForDoctor(doctorId, query);
    return {
      success: true,
      message: 'Patients retrieved successfully',
      data: result.items,
      meta: result.meta,
    };
  }
}