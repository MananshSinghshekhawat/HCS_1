import mongoose, { Schema, Document } from 'mongoose';

export enum OrgType {
  PRIVATE = 'Private',
  GOVERNMENT = 'Government',
  NGO = 'NGO'
}

export interface IOrganization extends Document {
  name: string;
  type: OrgType;
  billingTier: 'Free' | 'Subsidy' | 'Standard';
  location: {
    type: 'Point';
    coordinates: number[]; // [longitude, latitude]
  };
  address: string;
  contactEmail: string;
  contactPhone: string;
  totalBeds: number;
  availableBeds: number;
  resources: {
    ventilators: { total: number; available: number };
    icuBeds: { total: number; available: number };
    bloodBank: {
      'A+': number; 'A-': number;
      'B+': number; 'B-': number;
      'AB+': number; 'AB-': number;
      'O+': number; 'O-': number;
    };
  };
  operatingHours: {
    open: string; // HH:mm
    close: string; // HH:mm
    timezone: string;
  };
  specialtiesAvailable: string[];
  inventory: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const OrganizationSchema: Schema = new Schema({
  name: { type: String, required: true },
  type: { type: String, enum: Object.values(OrgType), required: true },
  billingTier: { type: String, enum: ['Free', 'Subsidy', 'Standard'], default: 'Standard' },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      required: true
    },
    coordinates: {
      type: [Number],
      required: true
    }
  },
  address: { type: String, required: true },
  contactEmail: { type: String, required: true },
  contactPhone: { type: String, required: true },
  totalBeds: { type: Number, default: 0 },
  availableBeds: { type: Number, default: 0 },
  resources: {
    ventilators: {
      total: { type: Number, default: 0 },
      available: { type: Number, default: 0 }
    },
    icuBeds: {
      total: { type: Number, default: 0 },
      available: { type: Number, default: 0 }
    },
    bloodBank: {
      'A+': { type: Number, default: 0 }, 'A-': { type: Number, default: 0 },
      'B+': { type: Number, default: 0 }, 'B-': { type: Number, default: 0 },
      'AB+': { type: Number, default: 0 }, 'AB-': { type: Number, default: 0 },
      'O+': { type: Number, default: 0 }, 'O-': { type: Number, default: 0 }
    }
  },
  operatingHours: {
    open: { type: String, default: '00:00' },
    close: { type: String, default: '23:59' },
    timezone: { type: String, default: 'UTC' }
  },
  specialtiesAvailable: [{ type: String }],
  inventory: [{ type: String }],
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

// Important: 2dsphere index for geospatial queries (distance calculation)
OrganizationSchema.index({ location: '2dsphere' });

export default mongoose.model<IOrganization>('Organization', OrganizationSchema);
