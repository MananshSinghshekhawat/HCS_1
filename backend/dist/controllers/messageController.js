"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMessages = void 0;
const Message_1 = __importDefault(require("../models/Message"));
// @desc    Get chat history between two users (usually patient and doctor)
// @route   GET /api/messages/:userId
// @access  Private
const getMessages = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const currentUserId = req.user._id;
    const otherUserId = req.params.userId;
    try {
        const messages = yield Message_1.default.find({
            $or: [
                { sender: currentUserId, receiver: otherUserId },
                { sender: otherUserId, receiver: currentUserId }
            ]
        }).sort({ createdAt: 1 }); // Oldest to newest for chat view
        res.json(messages);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error fetching messages' });
    }
});
exports.getMessages = getMessages;
