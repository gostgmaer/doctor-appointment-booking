import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import axios from 'axios';
import FormData from 'form-data';
import { Model } from 'mongoose';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { Appointment, AppointmentDocument } from '../appointment/appointment.schema';
import { Prescription, PrescriptionDocument } from './prescription.schema';
import { UploadPrescriptionDto } from './dto/upload-prescription.dto';

@Injectable()
export class PrescriptionService {
  constructor(
    @InjectModel(Prescription.name) private readonly prescriptionModel: Model<PrescriptionDocument>,
    @InjectModel(Appointment.name) private readonly appointmentModel: Model<AppointmentDocument>,
    private readonly configService: ConfigService,
  ) {}

  async uploadPrescription(user: AuthenticatedUser, file: Express.Multer.File, dto: UploadPrescriptionDto) {
    if (!file) {
      throw new BadRequestException('Prescription file is required');
    }

    if (dto.appointmentId) {
      const appointment = await this.appointmentModel.findOne({
        _id: dto.appointmentId,
        doctorId: user.doctorId,
      });

      if (!appointment) {
        throw new NotFoundException('Appointment not found for this doctor');
      }
    }

    const filePayload = new FormData();
    filePayload.append('files', file.buffer, {
      filename: file.originalname,
      contentType: file.mimetype,
      knownLength: file.size,
    });

    const uploadServiceUrl = this.configService.get<string>('files.uploadServiceUrl', { infer: true });
    const response = await axios.post(`${uploadServiceUrl}/upload`, filePayload, {
      headers: {
        ...filePayload.getHeaders(),
        'X-Tenant-Id': user.doctorId,
        'X-User-Id': user.userId,
        'X-User-Role': user.role,
      },
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
    });

    const uploaded = this.extractUploadedFile(response.data);
    if (!uploaded.url) {
      throw new BadRequestException('Upload service did not return a file URL');
    }

    const prescription = await this.prescriptionModel.create({
      doctorId: user.doctorId,
      appointmentId: dto.appointmentId,
      patientId: dto.patientId,
      title: dto.title,
      notes: dto.notes ?? '',
      fileUrl: uploaded.url,
      fileId: uploaded.id,
      filename: uploaded.filename ?? file.originalname,
      uploadedBy: user.userId,
    });

    return prescription;
  }

  async listForDoctor(doctorId: string) {
    return this.prescriptionModel.find({ doctorId }).sort({ createdAt: -1 }).lean();
  }

  private extractUploadedFile(payload: unknown) {
    const data = (payload as { data?: unknown })?.data ?? payload;
    const first = Array.isArray(data)
      ? data[0]
      : Array.isArray((data as { files?: unknown[] })?.files)
        ? (data as { files: unknown[] }).files[0]
        : (data as { file?: unknown })?.file ?? data;

    const fileData = first as {
      id?: string;
      _id?: string;
      fileId?: string;
      url?: string;
      fileUrl?: string;
      path?: string;
      filename?: string;
      originalname?: string;
    };

    return {
      id: fileData.id ?? fileData._id ?? fileData.fileId,
      url: fileData.url ?? fileData.fileUrl ?? fileData.path,
      filename: fileData.filename ?? fileData.originalname,
    };
  }
}