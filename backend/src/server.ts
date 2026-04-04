import 'dotenv/config';
import http from 'http';
import app from './app';
import { Server } from 'socket.io';
import connectDB from './config/db';
import Message from './models/Message';
import Organization from './models/Organization';

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// Initialize Socket.io
export const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Keep track of connected users (userId -> socketId)
const activeUsers = new Map<string, string>();

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);
  
  // When a user connects and provides their ID
  socket.on('addUser', (userId: string) => {
    activeUsers.set(userId, socket.id);
    console.log(`User ${userId} paired with socket ${socket.id}`);
    io.emit('getUsers', Array.from(activeUsers.keys()));
  });

  // Handle incoming message
  socket.on('sendMessage', async ({ senderId, receiverId, text }) => {
    try {
      // Save message to DB
      const message = await Message.create({
        sender: senderId,
        receiver: receiverId,
        text
      });

      // Find if receiver is active
      const receiverSocketId = activeUsers.get(receiverId);
      
      if (receiverSocketId) {
        // Emit to the specific user
        io.to(receiverSocketId).emit('getMessage', message);
      }
    } catch (error) {
      console.error('Error saving message in socket handler:', error);
    }
  });

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
    // Remove from active users
    io.emit('getUsers', Array.from(activeUsers.keys()));
  });

  // Emergency SOS Trigger (Advanced Dispatch)
  socket.on('triggerSOS', async (payload) => {
    console.log('CRITICAL: SOS Triggered', payload);
    
    let assignedOrganization = null;
    const requestedSpecialty = payload.specialty; // Optional: e.g. 'Cardiology'

    if (payload.lat && payload.lng) {
      try {
        // 1. Try to find the Optimal Responder (Specialty + Proximity + Bed)
        let query: any = { 
          'resources.icuBeds.available': { $gt: 0 }, 
          isActive: true 
        };

        if (requestedSpecialty) {
          query.specialtiesAvailable = requestedSpecialty;
        }

        const nearestHospitals = await Organization.aggregate([
          {
            $geoNear: {
              near: { type: 'Point', coordinates: [parseFloat(payload.lng), parseFloat(payload.lat)] },
              distanceField: 'distance',
              maxDistance: 100000, // 100km radius for SOS
              query,
              spherical: true
            }
          },
          { $limit: 1 }
        ]);

        if (nearestHospitals.length > 0) {
          assignedOrganization = nearestHospitals[0];
          payload.assignedHospital = {
            id: assignedOrganization._id,
            name: assignedOrganization.name,
            distance: (assignedOrganization.distance / 1000).toFixed(1) + ' km away',
            resources: assignedOrganization.resources,
            isSpecialtyMatch: !!requestedSpecialty
          };
          console.log(`SOS Optimal Dispatch to ${assignedOrganization.name} (MATCH: ${requestedSpecialty || 'General ICU'})`);
        } else if (requestedSpecialty) {
          // 2. Fallback: If specialty match fails, try any hospital with ICU beds
          const fallbackHospitals = await Organization.aggregate([
            {
              $geoNear: {
                near: { type: 'Point', coordinates: [parseFloat(payload.lng), parseFloat(payload.lat)] },
                distanceField: 'distance',
                maxDistance: 100000,
                query: { 'resources.icuBeds.available': { $gt: 0 }, isActive: true },
                spherical: true
              }
            },
            { $limit: 1 }
          ]);

          if (fallbackHospitals.length > 0) {
            assignedOrganization = fallbackHospitals[0];
            payload.assignedHospital = {
              id: assignedOrganization._id,
              name: assignedOrganization.name,
              distance: (assignedOrganization.distance / 1000).toFixed(1) + ' km away',
              note: `Priority: ${requestedSpecialty} needed (Specialty match failed - routing to General ICU)`
            };
          }
        }

        // 3. Last Fallback: Any hospital with general beds
        if (!assignedOrganization) {
          const generalHospitals = await Organization.aggregate([
            {
              $geoNear: {
                near: { type: 'Point', coordinates: [parseFloat(payload.lng), parseFloat(payload.lat)] },
                distanceField: 'distance',
                maxDistance: 100000,
                query: { availableBeds: { $gt: 0 }, isActive: true },
                spherical: true
              }
            },
            { $limit: 1 }
          ]);
          if (generalHospitals.length > 0) {
             assignedOrganization = generalHospitals[0];
             payload.assignedHospital = {
                id: assignedOrganization._id,
                name: assignedOrganization.name,
                distance: (assignedOrganization.distance / 1000).toFixed(1) + ' km away',
                note: 'General bed only - ICU full'
             };
          }
        }
      } catch (err) {
        console.error('Error finding nearest hospital for SOS:', err);
      }
    }

    // Broadcast emergency alert to all connected clients
    io.emit('emergencyAlert', payload);
  });
});

connectDB().then(() => {
  server.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  });
}).catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
