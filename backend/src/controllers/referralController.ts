import { Request, Response } from 'express';
import crypto from 'crypto';
import Referral from '../models/Referral';
import Consultation from '../models/Consultation';
import Organization from '../models/Organization';

// @desc    Create a referral
// @route   POST /api/referrals
// @access  Private (Doctor)
export const createReferral = async (req: Request, res: Response): Promise<void> => {
  const { toOrganizationId, consultationId, reason, notes } = req.body;
  const user = (req as any).user;

  try {
    const consultation = await Consultation.findById(consultationId);
    if (!consultation) {
      res.status(404).json({ message: 'Consultation not found' });
      return;
    }

    // Ensure the referring user is the assigned doctor
    if (consultation.doctor.toString() !== user.userId) {
      res.status(403).json({ message: 'Not authorized to refer this patient' });
      return;
    }

    const referralToken = crypto.randomBytes(24).toString('hex');

    const referral = await Referral.create({
      patient: consultation.patient,
      referredByDoctor: user.userId,
      fromOrganization: user.organization || null, // Assuming populated or embedded org in user
      toOrganization: toOrganizationId,
      consultation: consultationId,
      reason,
      notes,
      referralToken
    });

    res.status(201).json(referral);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error creating referral' });
  }
};

// @desc    Get all incoming referrals for an organization
// @route   GET /api/referrals/incoming
// @access  Private (Org Admin / Doctor)
export const getIncomingReferrals = async (req: Request, res: Response): Promise<void> => {
  const user = (req as any).user;

  try {
    if (!user.organization) {
      res.status(400).json({ message: 'User is not assigned to an organization' });
      return;
    }

    const referrals = await Referral.find({ toOrganization: user.organization })
      .populate('patient', 'firstName lastName')
      .populate('referredByDoctor', 'lastName')
      .populate('fromOrganization', 'name type');

    res.json(referrals);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error fetching incoming referrals' });
  }
};

// @desc    Access patient data via secure referral token
// @route   GET /api/referrals/access/:token
// @access  Public (Token based)
export const getReferralByToken = async (req: Request, res: Response): Promise<void> => {
  const { token } = req.params;

  try {
    const referral = await Referral.findOne({ referralToken: token })
      .populate('patient', 'firstName lastName bloodGroup dateOfBirth gender')
      .populate('consultation')
      .populate('referredByDoctor', 'firstName lastName')
      .populate('fromOrganization', 'name type');

    if (!referral) {
      res.status(404).json({ message: 'Invalid or expired referral token' });
      return;
    }

    if (referral.tokenExpiresAt < new Date()) {
      res.status(403).json({ message: 'Referral token has expired' });
      return;
    }

    // Audit log
    referral.accessedData.push(`${new Date().toISOString()}: Full data accessed`);
    await referral.save();

    res.json(referral);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error accessing referral' });
  }
};

// @desc    Update referral status
// @route   PUT /api/referrals/:id/status
// @access  Private (Org Admin / Doctor)
export const updateReferralStatus = async (req: Request, res: Response): Promise<void> => {
  const { status } = req.body;
  const user = (req as any).user;

  try {
    const referral = await Referral.findById(req.params.id);
    if (!referral) {
      res.status(404).json({ message: 'Referral not found' });
      return;
    }

    // Role check: Only the target organization can update status
    if (user.organization?.toString() !== referral.toOrganization.toString()) {
      res.status(403).json({ message: 'Unauthorized to update this referral' });
      return;
    }

    referral.status = status;
    await referral.save();

    res.json({ message: 'Referral status updated', referral });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error updating referral status' });
  }
};
