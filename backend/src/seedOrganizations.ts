import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Organization, { OrgType } from './models/Organization';
import DoctorProfile from './models/DoctorProfile';
import User from './models/User';

dotenv.config();

const dummyOrgs = [
  {
    name: "City Central Private Hospital",
    type: OrgType.PRIVATE,
    location: { type: 'Point', coordinates: [-122.4194, 37.7749] }, // San Francisco CA
    address: "100 Main St, SF, CA",
    contactEmail: "admin@citycentral.com",
    contactPhone: "+15550100",
    totalBeds: 150,
    availableBeds: 24,
    inventory: ["MRI", "CT Scan", "Level III Trauma Center"]
  },
  {
    name: "Bay Area Government General",
    type: OrgType.GOVERNMENT,
    location: { type: 'Point', coordinates: [-122.4089, 37.7816] }, // Nearby in SF
    address: "250 Civic Blvd, SF, CA",
    contactEmail: "info@sfgovhospital.org",
    contactPhone: "+15550101",
    totalBeds: 400,
    availableBeds: 110,
    inventory: ["Ventilators", "ICU", "Burn Unit"]
  },
  {
    name: "Hope Foundation Clinic",
    type: OrgType.NGO,
    location: { type: 'Point', coordinates: [-122.4312, 37.7694] },
    address: "500 Charity Ln, SF, CA",
    contactEmail: "reachout@hopefoundation.ngo",
    contactPhone: "+15550102",
    totalBeds: 50,
    availableBeds: 45,
    inventory: ["Primary Care", "Vaccines", "X-Ray"]
  }
];

const seedOrgs = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/HCS');
    console.log('MongoDB Connected for Seeding');

    // Clear existing
    await Organization.deleteMany({});
    
    // Insert new
    const insertedOrgs = await Organization.insertMany(dummyOrgs);
    console.log(`${insertedOrgs.length} Organizations inserted`);

    // Assign existing doctors to random orgs
    const doctors = await DoctorProfile.find({});
    
    if (doctors.length === 0) {
      console.log('No doctors found to assign to organizations. Proceed to register and verify some.');
    } else {
      let orgIndex = 0;
      for (const doc of doctors) {
        const orgId = insertedOrgs[orgIndex]._id;
        
        doc.organization = orgId as any;
        await doc.save();

        await User.findByIdAndUpdate(doc.user, { organization: orgId });

        console.log(`Assigned Doctor ${doc._id} to Org ${insertedOrgs[orgIndex].name}`);
        
        orgIndex = (orgIndex + 1) % insertedOrgs.length;
      }
    }

    console.log('Seeding Complete');
    process.exit();
  } catch (error) {
    console.error('Seeding Error:', error);
    process.exit(1);
  }
};

seedOrgs();
