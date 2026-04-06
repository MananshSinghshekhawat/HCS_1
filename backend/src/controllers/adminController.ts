import { Request, Response } from 'express';
import Consultation from '../models/Consultation';

/**
 * @route   GET /api/admin/health-heatmap
 * @access  Private (Admin/SuperAdmin)
 * @desc    Aggregates symptoms and locations for regional outbreak heatmap
 */
export const getSymptomHeatmap = async (req: Request, res: Response): Promise<void> => {
  const { symptom, days = 7 } = req.query;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - Number(days));

  try {
    const query: any = {
      createdAt: { $gte: startDate },
      location: { $exists: true }
    };

    if (symptom) {
      query.symptoms = { $regex: symptom as string, $options: 'i' };
    }

    const data = await Consultation.find(query)
      .select('location symptoms riskScore createdAt')
      .lean();

    // Map to a more compact format for the heatmap layer: [lat, lng, intensity]
    const heatmapPoints = data
      .filter(c => c.location && c.location.coordinates)
      .map(c => {
        let intensity = 0.4; // Base intensity
        if (c.riskScore === 'Red') intensity = 1.0;
        else if (c.riskScore === 'Yellow') intensity = 0.7;

        return {
          lat: c.location!.coordinates[1],
          lng: c.location!.coordinates[0],
          intensity,
          symptom: c.symptoms.substring(0, 50) + '...',
          date: c.createdAt
        };
      });

    res.json(heatmapPoints);
  } catch (error) {
    console.error('Heatmap Data Error:', error);
    res.status(500).json({ message: 'Failed to generate heatmap data' });
  }
};
