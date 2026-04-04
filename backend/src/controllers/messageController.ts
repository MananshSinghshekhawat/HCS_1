import { Request, Response } from 'express';
import Message from '../models/Message';

// @desc    Get chat history between two users (usually patient and doctor)
// @route   GET /api/messages/:userId
// @access  Private
export const getMessages = async (req: Request, res: Response): Promise<void> => {
  const currentUserId = (req as any).user._id;
  const otherUserId = req.params.userId;

  try {
    const messages = await Message.find({
      $or: [
        { sender: currentUserId, receiver: otherUserId },
        { sender: otherUserId, receiver: currentUserId }
      ]
    }).sort({ createdAt: 1 }); // Oldest to newest for chat view

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching messages' });
  }
};
