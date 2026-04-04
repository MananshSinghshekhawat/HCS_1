import mongoose, { Schema, Document } from 'mongoose';

export interface IDoctorProfile extends Document {
  user: mongoose.Types.ObjectId;
  organization?: mongoose.Types.ObjectId; // Denormalized for rapid aggregate matching
  specialty: string;
  licenseNumber: string;
  education: string[];
  experienceYears: number;
  bio: string;
  isVerified: boolean;
  consultationFee: number;
  availableDays: string[];
  medicalCollege: string;
  certificates: string[];
  clinicAddress: string;
  createdAt: Date;
  updatedAt: Date;
}

const DoctorProfileSchema: Schema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  organization: { type: Schema.Types.ObjectId, ref: 'Organization' },
  specialty: { type: String, required: true },
  licenseNumber: { type: String, required: true, unique: true },
  education: [{ type: String }],
  experienceYears: { type: Number, required: true },
  bio: { type: String },
  isVerified: { type: Boolean, default: false },
  consultationFee: { type: Number, required: true, default: 0 },
  availableDays: [{ type: String }],
  medicalCollege: { type: String, required: true },
  certificates: [{ type: String }],
  clinicAddress: { type: String, required: true }
}, {
  timestamps: true
});

export default mongoose.model<IDoctorProfile>('DoctorProfile', DoctorProfileSchema);
