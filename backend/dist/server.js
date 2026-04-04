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
exports.io = void 0;
const http_1 = __importDefault(require("http"));
const app_1 = __importDefault(require("./app"));
const socket_io_1 = require("socket.io");
const db_1 = __importDefault(require("./config/db"));
const Message_1 = __importDefault(require("./models/Message"));
const PORT = process.env.PORT || 5000;
const server = http_1.default.createServer(app_1.default);
// Initialize Socket.io
exports.io = new socket_io_1.Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});
// Keep track of connected users (userId -> socketId)
const activeUsers = new Map();
exports.io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);
    // When a user connects and provides their ID
    socket.on('addUser', (userId) => {
        activeUsers.set(userId, socket.id);
        console.log(`User ${userId} paired with socket ${socket.id}`);
        exports.io.emit('getUsers', Array.from(activeUsers.keys()));
    });
    // Handle incoming message
    socket.on('sendMessage', (_a) => __awaiter(void 0, [_a], void 0, function* ({ senderId, receiverId, text }) {
        try {
            // Save message to DB
            const message = yield Message_1.default.create({
                sender: senderId,
                receiver: receiverId,
                text
            });
            // Find if receiver is active
            const receiverSocketId = activeUsers.get(receiverId);
            if (receiverSocketId) {
                // Emit to the specific user
                exports.io.to(receiverSocketId).emit('getMessage', message);
            }
        }
        catch (error) {
            console.error('Error saving message in socket handler:', error);
        }
    }));
    socket.on('disconnect', () => {
        console.log(`Socket disconnected: ${socket.id}`);
        // Remove from active users
        activeUsers.forEach((value, key) => {
            if (value === socket.id) {
                activeUsers.delete(key);
            }
        });
        exports.io.emit('getUsers', Array.from(activeUsers.keys()));
    });
});
(0, db_1.default)().then(() => {
    server.listen(PORT, () => {
        console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
    });
}).catch(err => {
    console.error('Failed to start server:', err);
    process.exit(1);
});
