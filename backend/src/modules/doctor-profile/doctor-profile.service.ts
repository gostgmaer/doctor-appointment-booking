import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { UpdateDoctorProfileDto } from './dto/update-doctor-profile.dto';
import { DoctorProfile, DoctorProfileDocument } from './doctor-profile.schema';

@Injectable()
export class DoctorProfileService {
  constructor(
    @InjectModel(DoctorProfile.name)
    private readonly doctorProfileModel: Model<DoctorProfileDocument>,
    private readonly configService: ConfigService,
  ) {}

  async getOrCreateForDoctor(user: AuthenticatedUser) {
    return this.doctorProfileModel.findOneAndUpdate(
      { doctorId: user.doctorId },
      {
        $setOnInsert: {
          doctorId: user.doctorId,
          email: user.email,
          fullName: user.email.split('@')[0],
          specialization: 'General Practice',
          clinicName: 'My Clinic',
          clinicAddress: 'Update clinic address',
          city: 'Update city',
          phone: 'Update phone number',
          about: '',
          consultationFee: 0,
          timezone: 'Asia/Kolkata',
          bookingEnabled: true,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }

  async updateForDoctor(user: AuthenticatedUser, dto: UpdateDoctorProfileDto) {
    return this.doctorProfileModel.findOneAndUpdate(
      { doctorId: user.doctorId },
      {
        $set: {
          ...dto,
          doctorId: user.doctorId,
          email: user.email,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }

  async getPublicProfile(doctorId: string) {
    const profile = await this.doctorProfileModel.findOne({ doctorId }).lean();
    if (!profile) {
      throw new NotFoundException('Doctor profile not found');
    }

    const frontendUrl = this.configService.get<string>('frontendUrl', { infer: true }) ?? 'http://localhost:3001';

    return {
      doctorId: profile.doctorId,
      fullName: profile.fullName,
      specialization: profile.specialization,
      clinicName: profile.clinicName,
      clinicAddress: profile.clinicAddress,
      city: profile.city,
      phone: profile.phone,
      whatsappNumber: profile.whatsappNumber,
      about: profile.about,
      consultationFee: profile.consultationFee,
      timezone: profile.timezone,
      bookingEnabled: profile.bookingEnabled,
      bookingLink: `${frontendUrl.replace(/\/$/, '')}/book/${profile.doctorId}`,
    };
  }
}