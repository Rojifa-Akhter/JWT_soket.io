// import express from 'express';
// import { createServer } from 'http';
// import { Server as socketIo } from 'socket.io';
// import jwt from 'jwt-simple';

// const app = express();
// const server = createServer(app);

// const JWT_SECRET = 'your_jwt_secret'; // Same as in Laravel

// const io = new socketIo(server, {
//   cors: {
//     origin: "*"
//   }
// });

// let connectedUsers = [];

// io.use((socket, next) => {
//   const token = socket.handshake.query.token;
//   if (!token) return next(new Error('Authentication error'));

//   try {
//     const decoded = jwt.decode(token, JWT_SECRET);
//     socket.user = decoded;
//     next();
//   } catch (error) {
//     next(new Error('Authentication error'));
//   }
// });

// io.on('connection', (socket) => {
//   console.log('A user connected:', socket.user.email);

//   // Add the connected user to the array
//   connectedUsers.push({ userId: socket.user.id, socketId: socket.id });
//   console.log('Connected Users:', connectedUsers);

//   socket.on('send_message', (data) => {
//     const { message, receiverId } = data;
//     console.log('Receiver ID:', receiverId);

//     // Find the receiver from connected users
//     const receiver = connectedUsers.find(user => user.userId == receiverId);

//     if (receiver) {
//       // message to the receiver
//       io.to(receiver.socketId).emit('receive message', {
//         message,
//         senderId: socket.user.id,
//         receiverId
//       });
//       console.log('Message sent to receiver:', receiverId, { message });
//     } else {
//       console.log('Receiver not found.');
//     }

//   });

//   socket.on('disconnect', () => {
//     // Remove user from the connectedUsers list when they disconnect
//     connectedUsers = connectedUsers.filter(user => user.socketId !== socket.id);
//     io.emit('update users', connectedUsers);
//   });
// });

// server.listen(3000, "127.0.0.1", () => {
//     console.log("Server running at http://127.0.0.1:3000");
// })

import express from 'express';
import { createServer } from 'http';
import { Server as socketIo } from 'socket.io'; // Import with alias 'socketIo'
import jwt from 'jwt-simple';

const app = express();
const server = createServer(app);

const io = new socketIo(server, { // Use 'socketIo' alias here
    cors: {
        origin: "*",
    },
});

const users = {};
const groups = {};

io.on("connection", (socket) => {
    console.log(`User connected: ${socket.id}`);

    // 'login' event with socket ID
    socket.on("login", ({ userId }) => {
        users[userId] = socket.id;
        console.log(`User logged in: ${userId}`);
        io.emit("login", userId);
    });

    // Private messages
    socket.on("private-message", ({ receiverId, message }) => {
        const senderId = socket.id;
        console.log(
            `Sending private message from ${senderId} to ${receiverId}: ${message}`
        );

        // Check if the receiver is online
        if (users[receiverId]) {
            io.to(users[receiverId]).emit("private-message", {
                senderId,
                message,
            });
            io.to(senderId).emit("private-message", {
                senderId,
                message,
            });
        } else {
            console.log(`User ${receiverId} not found or offline.`);
        }
    });

    // Join a group
    socket.on("join_group", ({ userId, groupId }) => {
        socket.join(groupId);
        if (!groups[groupId]) {
            groups[groupId] = [];
        }
        groups[groupId].push(userId);
        console.log(`User ${userId} joined group ${groupId}`);

        io.to(groupId).emit("join_group", `${userId} has joined the group.`);
    });

    // Leave a group
    socket.on("leave_group", ({ userId, groupId }) => {
        socket.leave(groupId); // Remove user from the group room
        if (groups[groupId]) {
            groups[groupId] = groups[groupId].filter((id) => id !== userId); // Remove user from group list
        }
        console.log(`User ${userId} left group ${groupId}`);

        io.to(groupId).emit("leave_group", `${userId} has left the group.`);
    });

    // Group messages
    socket.on("group_message", ({ groupId, senderId, message }) => {
        console.log(`Group message in ${groupId} from ${senderId}: ${message}`);

        io.to(groupId).emit("group_message", { senderId, message });
    });

    // Handle user disconnection and clean up
    socket.on("disconnect", () => {
        console.log(`User disconnected: ${socket.id}`);

        // Clean up user from the users object
        for (const [userId, socketId] of Object.entries(users)) {
            if (socketId === socket.id) {
                delete users[userId];
                break;
            }
        }
        console.log("Current users:", users);
    });
});

server.listen(3000, "127.0.0.1", () => {
    console.log("Server running at http://127.0.0.1:3000");
});
