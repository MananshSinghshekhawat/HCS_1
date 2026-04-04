import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User, { UserRole } from '../models/User';
import generateToken from '../utils/generateToken';

export const registerUser = async (req: Request, res: Response): Promise<void> => {
  const { firstName, lastName, email, password, role, phone, dateOfBirth, gender, bloodGroup, address } = req.body;

  if (!firstName || !lastName || !email || !password) {
    res.status(400).json({ message: 'Please provide all required fields' });
    return;
  }

  const userExists = await User.findOne({ email });

  if (userExists) {
    res.status(400).json({ message: 'User already exists' });
    return;
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  const userRole = Object.values(UserRole).includes(role) ? role : UserRole.PATIENT;

  const user = await User.create({
    firstName,
    lastName,
    email,
    passwordHash,
    role: userRole,
    phone,
    dateOfBirth,
    gender,
    bloodGroup,
    address
  });

  if (user) {
    res.status(201).json({
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      token: generateToken(user._id as unknown as string, user.role),
    });
  } else {
    res.status(400).json({ message: 'Invalid user data' });
  }
};

export const loginUser = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });

  if (user && (await bcrypt.compare(password, user.passwordHash))) {
    res.json({
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      token: generateToken(user._id as unknown as string, user.role),
    });
  } else {
    res.status(401).json({ message: 'Invalid email or password' });
  }
};

export const getUserProfile = async (req: Request, res: Response): Promise<void> => {
  const user = await User.findById((req as any).user._id);

  if (user) {
    res.json({
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      phone: user.phone,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender,
      bloodGroup: user.bloodGroup,
      address: user.address
    });
  } else {
    res.status(404).json({ message: 'User not found' });
  }
};

// Forgot Password Flow Mock
export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  const { email } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    res.status(404).json({ message: 'User with this email does not exist' });
    return;
  }

  // Generate simple temporary reset token for mock purposes
  const resetToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET as string, { expiresIn: '15m' });
  
  // In a real scenario, we would send this token via email (e.g., SendGrid/Nodemailer)
  // For now, we simulate success and return the link/token for verification.
  const resetUrl = `http://localhost:5173/reset-password?token=${resetToken}`;
  console.log('Password reset link:', resetUrl);

  res.status(200).json({ message: 'Password reset link sent to email' });
};

// Reset Password
export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  const { token, newPassword } = req.body;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as any;
    const user = await User.findById(decoded.id);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.status(200).json({ message: 'Password reset successful' });
  } catch (error) {
    res.status(400).json({ message: 'Invalid or expired token' });
  }
};
