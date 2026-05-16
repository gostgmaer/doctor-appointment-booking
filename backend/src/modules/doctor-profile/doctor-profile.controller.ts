import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { UpdateDoctorProfileDto } from './dto/update-doctor-profile.dto';
import { DoctorProfileService } from './doctor-profile.service';

@Controller('doctor-profile')
export class DoctorProfileController {
  constructor(private readonly doctorProfileService: DoctorProfileService) {}

  @Get('public/:doctorId')
  @Public()
  async getPublicProfile(@Param('doctorId') doctorId: string) {
    const profile = await this.doctorProfileService.getPublicProfile(doctorId);
    return {
      success: true,
      message: 'Doctor public profile retrieved successfully',
      data: profile,
    };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('doctor', 'admin', 'super_admin')
  async getMyProfile(@CurrentUser() user: AuthenticatedUser) {
    const profile = await this.doctorProfileService.getOrCreateForDoctor(user);
    return {
      success: true,
      message: 'Doctor profile retrieved successfully',
      data: profile,
    };
  }

  @Put('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('doctor', 'admin', 'super_admin')
  async updateMyProfile(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateDoctorProfileDto) {
    const profile = await this.doctorProfileService.updateForDoctor(user, dto);
    return {
      success: true,
      message: 'Doctor profile updated successfully',
      data: profile,
    };
  }
}