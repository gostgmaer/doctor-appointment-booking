import {
  Controller,
  Get,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  Body,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { UploadPrescriptionDto } from './dto/upload-prescription.dto';
import { PrescriptionService } from './prescription.service';

@Controller('prescriptions')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('doctor', 'admin', 'super_admin')
export class PrescriptionController {
  constructor(private readonly prescriptionService: PrescriptionService) {}

  @Get()
  async listPrescriptions(@CurrentUser() user: AuthenticatedUser) {
    const items = await this.prescriptionService.listForDoctor(user.doctorId);
    return {
      success: true,
      message: 'Prescriptions retrieved successfully',
      data: items,
    };
  }

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  async uploadPrescription(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadPrescriptionDto,
  ) {
    const prescription = await this.prescriptionService.uploadPrescription(user, file, dto);
    return {
      success: true,
      message: 'Prescription uploaded successfully',
      data: prescription,
    };
  }
}