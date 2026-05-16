import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { ListPatientsDto } from './dto/list-patients.dto';
import { Patient, PatientDocument } from './patient.schema';

type UpsertPatientInput = {
  doctorId: string;
  name: string;
  phone: string;
  email?: string;
  appointmentAt?: Date;
};

@Injectable()
export class PatientService {
  constructor(@InjectModel(Patient.name) private readonly patientModel: Model<PatientDocument>) {}

  async upsertPatient(input: UpsertPatientInput) {
    return this.patientModel.findOneAndUpdate(
      { doctorId: input.doctorId, phone: input.phone },
      {
        $set: {
          name: input.name,
          phone: input.phone,
          email: input.email,
          lastAppointmentAt: input.appointmentAt,
        },
        $setOnInsert: {
          doctorId: input.doctorId,
          notes: '',
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }

  async recordAppointment(patientId: string, appointmentAt?: Date) {
    return this.patientModel.findByIdAndUpdate(
      patientId,
      {
        $inc: { appointmentsCount: 1 },
        ...(appointmentAt ? { $set: { lastAppointmentAt: appointmentAt } } : {}),
      },
      { new: true },
    );
  }

  async listForDoctor(doctorId: string, query: ListPatientsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const filter: FilterQuery<PatientDocument> = { doctorId };

    if (query.search) {
      filter.$or = [
        { name: { $regex: query.search, $options: 'i' } },
        { phone: { $regex: query.search, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.patientModel
        .find(filter)
        .sort({ lastAppointmentAt: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.patientModel.countDocuments(filter),
    ]);

    return {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }
}