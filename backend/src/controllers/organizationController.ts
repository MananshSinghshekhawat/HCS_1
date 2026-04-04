import { Request, Response } from 'express';
import Organization from '../models/Organization';
import Consultation from '../models/Consultation';
import DoctorProfile from '../models/DoctorProfile';

// @desc    Get nearby organizations based on location
// @route   GET /api/organizations/nearby?lat=...&lng=...&radius=...
// @access  Public or Private
export const getNearbyOrganizations = async (req: Request, res: Response): Promise<void> => {
  const { lat, lng, radius, type, specialty, openNow } = req.query;

  try {
    if (!lat || !lng) {
      res.status(400).json({ message: 'Latitude and longitude are required' });
      return;
    }

    const maxDistance = radius ? parseInt(radius as string, 10) : 50000; // 50km default
    
    // Build match query for filters
    const matchQuery: any = { isActive: true };
    
    if (type) {
      matchQuery.type = { $in: (type as string).split(',') };
    }
    
    if (specialty) {
      matchQuery.specialtiesAvailable = { $in: [(specialty as string)] };
    }

    const orgs = await Organization.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [parseFloat(lng as string), parseFloat(lat as string)] },
          distanceField: 'distance',
          maxDistance: maxDistance,
          query: matchQuery,
          spherical: true
        }
      }
    ]);

    // Handle "openNow" filter manually or via aggregate if complex, but simple version:
    let filteredOrgs = orgs;
    if (openNow === 'true') {
      const now = new Date();
      const currentHHmm = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      
      filteredOrgs = orgs.filter((org: any) => {
        if (!org.operatingHours) return true; // Default to open if not specified
        const { open, close } = org.operatingHours;
        return currentHHmm >= open && currentHHmm <= close;
      });
    }

    res.json(filteredOrgs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error fetching nearby organizations' });
  }
};

// @desc    Get single organization profile
// @route   GET /api/organizations/:id
// @access  Public or Private
export const getOrganizationById = async (req: Request, res: Response): Promise<void> => {
  try {
    const org = await Organization.findById(req.params.id);
    if (!org) {
      res.status(404).json({ message: 'Organization not found' });
      return;
    }
    
    // Calculate busy status or active consults dynamically here
    const doctorProfiles = await DoctorProfile.find({ organization: org._id });
    const doctorIds = doctorProfiles.map(dp => dp.user);

    const activeConsultations = await Consultation.countDocuments({
      doctor: { $in: doctorIds },
      status: { $in: ['Pending', 'Scheduled'] }
    });

    let busyStatus = 'Low';
    if (org.availableBeds === 0) {
      busyStatus = 'Critical - Full';
    } else if (activeConsultations > org.availableBeds * 2) {
      busyStatus = 'High';
    } else if (activeConsultations > org.availableBeds) {
      busyStatus = 'Medium';
    }

    res.json({ ...org.toObject(), activeConsultations, busyStatus });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error fetching organization' });
  }
};

// @desc    Update organization resources
// @route   PUT /api/organizations/:id/resources
// @access  Private (Org Admin)
export const updateOrganizationResources = async (req: Request, res: Response): Promise<void> => {
  const { resources } = req.body;
  const user = (req as any).user;

  try {
    const org = await Organization.findById(req.params.id);
    if (!org) {
      res.status(404).json({ message: 'Organization not found' });
      return;
    }

    // Role check: Only Org Admin of THIS org can update
    const userOrgId = user.organization?.toString();
    if (user.role !== 'OrganizationAdmin' || userOrgId !== org._id.toString()) {
      res.status(403).json({ message: 'Unauthorized to update these resources' });
      return;
    }

    org.resources = { ...org.resources, ...resources };
    await org.save();

    res.json({ message: 'Resources updated successfully', resources: org.resources });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error updating resources' });
  }
};
