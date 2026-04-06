import mongoose, { Schema, Document } from 'mongoose';

export enum ConsultationStatus {
  PENDING = 'Pending',
  SCHEDULED = 'Scheduled',
  ACCEPTED = 'Accepted',
  COMPLETED = 'Completed',
  CANCELLED = 'Cancelled'
}

export interface IConsultation extends Document {
  patient: mongoose.Types.ObjectId;
  doctor: mongoose.Types.ObjectId;
  symptoms: string;
  medicalHistory: string;
  preferredDate?: Date;
  scheduledTime?: Date;
  status: ConsultationStatus;
  notes?: string;
  riskScore?: 'Red' | 'Yellow' | 'Green';
  aiAnalysis?: string;
  medicalReports?: {
    fileUrl: string;
    fileType: string;
    aiSummary?: string;
    extractedText?: string;
  }[];
  prescription?: {
    medications: string[];
    instructions: string;
    pdfUrl?: string;
    issuedAt: Date;
  };
  location?: {
    type: string;
    coordinates: number[];
  };
  cost?: number;
  costType?: 'Free' | 'Subsidy' | 'Standard';
  createdAt: Date;
  updatedAt: Date;
}

const ConsultationSchema: Schema = new Schema({
  patient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  doctor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  symptoms: { type: String, required: true },
  medicalHistory: { type: String, required: true },
  preferredDate: { type: Date },
  scheduledTime: { type: Date },
  status: { type: String, enum: Object.values(ConsultationStatus), default: ConsultationStatus.PENDING },
  notes: { type: String },
  riskScore: { type: String, enum: ['Red', 'Yellow', 'Green'] },
  aiAnalysis: { type: String },
  medicalReports: [{
    fileUrl: { type: String, required: true },
    fileType: { type: String, required: true }, // 'image/jpeg', 'application/dicom', etc.
    aiSummary: { type: String },
    extractedText: { type: String }
  }],
  prescription: {
    medications: [{ type: String }],
    instructions: { type: String },
    pdfUrl: { type: String },
    issuedAt: { type: Date }
  },
  location: {
    type: {
      type: String,
      enum: ['Point']
    },
    coordinates: {
      type: [Number]
    }
  },
  cost: { type: Number },
  costType: { type: String, enum: ['Free', 'Subsidy', 'Standard'] }
}, {
  timestamps: true
});

ConsultationSchema.index({ location: '2dsphere' });

export default mongoose.model<IConsultation>('Consultation', ConsultationSchema);
