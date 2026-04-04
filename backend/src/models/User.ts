import mongoose, { Schema, Document } from 'mongoose';

export enum UserRole {
  PATIENT = 'Patient',
  DOCTOR = 'Doctor',
  ADMIN = 'Admin',
  ORG_ADMIN = 'OrganizationAdmin',
  SUPER_ADMIN = 'SuperAdmin'
}

export interface IUser extends Document {
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  phone?: string;
  dateOfBirth?: Date;
  gender?: string;
  bloodGroup?: string;
  address?: string;
  profileImage?: string;
  doctorProfile?: mongoose.Types.ObjectId; // Reference to DoctorProfile if role is DOCTOR
  organization?: mongoose.Types.ObjectId;  // Multi-tenant Org tracking
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: Object.values(UserRole), default: UserRole.PATIENT },
  phone: { type: String },
  dateOfBirth: { type: Date },
  gender: { type: String },
  bloodGroup: { type: String },
  address: { type: String },
  profileImage: { type: String },
  doctorProfile: { type: Schema.Types.ObjectId, ref: 'DoctorProfile' },
  organization: { type: Schema.Types.ObjectId, ref: 'Organization' }
}, {
  timestamps: true
});

export default mongoose.model<IUser>('User', UserSchema);
