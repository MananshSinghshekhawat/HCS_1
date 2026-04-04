import mongoose, { Schema, Document } from 'mongoose';

export enum ReferralStatus {
  PENDING = 'Pending',
  ACCEPTED = 'Accepted',
  REJECTED = 'Rejected',
  COMPLETED = 'Completed'
}

export interface IReferral extends Document {
  patient: mongoose.Types.ObjectId;
  referredByDoctor: mongoose.Types.ObjectId;
  fromOrganization?: mongoose.Types.ObjectId;
  toOrganization: mongoose.Types.ObjectId;
  consultation: mongoose.Types.ObjectId;
  reason: string;
  notes: string;
  status: ReferralStatus;
  referralToken: string;
  tokenExpiresAt: Date;
  accessedData: string[];
  createdAt: Date;
  updatedAt: Date;
}

const ReferralSchema: Schema = new Schema({
  patient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  referredByDoctor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  fromOrganization: { type: Schema.Types.ObjectId, ref: 'Organization' },
  toOrganization: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
  consultation: { type: Schema.Types.ObjectId, ref: 'Consultation', required: true },
  reason: { type: String, required: true },
  notes: { type: String },
  status: { type: String, enum: Object.values(ReferralStatus), default: ReferralStatus.PENDING },
  referralToken: { type: String, required: true, unique: true },
  tokenExpiresAt: { type: Date, required: true, default: () => new Date(Date.now() + 72 * 60 * 60 * 1000) }, // 72 hours
  accessedData: [{ type: String }]
}, {
  timestamps: true
});

export default mongoose.model<IReferral>('Referral', ReferralSchema);
