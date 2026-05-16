import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { AppointmentService } from './appointment.service';
import { AvailableSlotsDto } from './dto/available-slots.dto';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { ListAppointmentsDto } from './dto/list-appointments.dto';
import { UpdateAppointmentStatusDto } from './dto/update-appointment-status.dto';

@Controller('appointments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AppointmentController {
  constructor(private readonly appointmentService: AppointmentService) {}

  @Get('public/:doctorId/slots')
  @Public()
  async getAvailableSlots(@Param('doctorId') doctorId: string, @Query() query: AvailableSlotsDto) {
    const slots = await this.appointmentService.getAvailableSlots(doctorId, query);
    return {
      success: true,
      message: 'Available slots retrieved successfully',
      data: slots,
    };
  }

  @Post('public/:doctorId/book')
  @Public()
  async bookAppointment(@Param('doctorId') doctorId: string, @Body() dto: CreateAppointmentDto) {
    const result = await this.appointmentService.bookPublicAppointment(doctorId, dto);
    return {
      success: true,
      message: 'Appointment booked successfully',
      data: result,
    };
  }

  @Get()
  @Roles('doctor', 'admin', 'super_admin')
  async listAppointments(@CurrentUser() user: AuthenticatedUser, @Query() query: ListAppointmentsDto) {
    const result = await this.appointmentService.listAppointments(user, query);
    return {
      success: true,
      message: 'Appointments retrieved successfully',
      data: result.items,
      meta: result.meta,
    };
  }

  @Get('dashboard-summary')
  @Roles('doctor', 'admin', 'super_admin')
  async getDashboardSummary(@CurrentUser() user: AuthenticatedUser, @Query('doctorId') doctorId?: string) {
    const summary = await this.appointmentService.getDashboardSummary(user, doctorId);
    return {
      success: true,
      message: 'Appointment summary retrieved successfully',
      data: summary,
    };
  }

  @Post('call-next')
  @Roles('doctor', 'admin', 'super_admin')
  async callNextPatient(@CurrentUser() user: AuthenticatedUser, @Body('date') date: string, @Body('doctorId') doctorId?: string) {
    const status = await this.appointmentService.callNextPatient(user, date, doctorId);
    return {
      success: true,
      message: 'Next patient called successfully',
      data: status,
    };
  }

  @Patch(':id/status')
  @Roles('doctor', 'admin', 'super_admin')
  async updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateAppointmentStatusDto,
  ) {
    const appointment = await this.appointmentService.updateStatus(user, id, dto);
    return {
      success: true,
      message: 'Appointment status updated successfully',
      data: appointment,
    };
  }
}