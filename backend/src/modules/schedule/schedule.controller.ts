import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { UpdateScheduleDto } from './dto/update-schedule.dto';
import { ScheduleService } from './schedule.service';

@Controller('schedule')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('doctor', 'admin', 'super_admin')
export class ScheduleController {
  constructor(private readonly scheduleService: ScheduleService) {}

  @Get('me')
  async getMySchedule(@CurrentUser() user: AuthenticatedUser) {
    const schedule = await this.scheduleService.getOrCreateForDoctor(user.doctorId);
    return {
      success: true,
      message: 'Schedule retrieved successfully',
      data: schedule,
    };
  }

  @Put('me')
  async updateMySchedule(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateScheduleDto) {
    const schedule = await this.scheduleService.updateForDoctor(user.doctorId, dto);
    return {
      success: true,
      message: 'Schedule updated successfully',
      data: schedule,
    };
  }
}