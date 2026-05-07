const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://localhost:3001",
      "http://127.0.0.1:3001",
    ],
    methods: ["GET", "POST"],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// ─── In-Memory Storage ────────────────────────────────────────────────────────
// To swap with a real DB later, replace each section's read/write with DB calls.

const rooms = {
  general: {
    id: "general",
    name: "General",
    description: "Welcome to the main room!",
  },
  random: { id: "random", name: "Random", description: "Anything goes here." },
  techtalk: {
    id: "techtalk",
    name: "Tech Talk",
    description: "Discuss tech, tools, and code.",
  },
};

// { roomId: [ { id, text, sender, senderId, timestamp, roomId, reactions, replyTo } ] }
const messages = { general: [], random: [], techtalk: [] };
const HISTORY_PAGE_SIZE = 30;

// { socketId: { id, username, currentRoom, lastSeen, socketId } }
const onlineUsers = {};

// { roomId: { username: timeoutRef } }
const typingUsers = {};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getOnlineUsersList() {
  return Object.values(onlineUsers).map(
    ({ id, username, currentRoom, lastSeen }) => ({
      id,
      username,
      currentRoom,
      lastSeen,
    }),
  );
}

function broadcastPresence() {
  io.emit("presence-update", getOnlineUsersList());
}

function systemMessage(roomId, text) {
  const msg = {
    id: uuidv4(),
    text,
    sender: "System",
    senderId: "system",
    timestamp: new Date().toISOString(),
    roomId,
    reactions: {},
    replyTo: null,
    isSystem: true,
  };
  if (messages[roomId]) messages[roomId].push(msg);
  return msg;
}

// ─── Health Check ─────────────────────────────────────────────────────────────

app.get("/health", (_, res) =>
  res.json({ status: "ok", rooms: Object.keys(rooms) }),
);
app.get("/rooms", (_, res) => res.json(Object.values(rooms)));

// ─── Socket.io ────────────────────────────────────────────────────────────────

io.on("connection", (socket) => {
  console.log(`[CONNECT] ${socket.id}`);

  // ── join-app: user logs in ──────────────────────────────────────────────────
  socket.on("join-app", ({ username }) => {
    if (!username || typeof username !== "string") return;
    username = username.trim().slice(0, 30);

    // Prevent duplicate usernames
    const isDuplicate = Object.values(onlineUsers).some(
      (u) =>
        u.username.toLowerCase() === username.toLowerCase() &&
        u.socketId !== socket.id,
    );
    if (isDuplicate) {
      socket.emit("join-error", {
        message: "Username already taken. Please choose another.",
      });
      return;
    }

    onlineUsers[socket.id] = {
      id: uuidv4(),
      username,
      currentRoom: null,
      lastSeen: new Date().toISOString(),
      socketId: socket.id,
    };

    socket.emit("join-success", {
      user: onlineUsers[socket.id],
      rooms: Object.values(rooms),
    });

    broadcastPresence();
    console.log(`[LOGIN] ${username} (${socket.id})`);
  });

  // ── join-room ───────────────────────────────────────────────────────────────
  socket.on("join-room", ({ roomId }) => {
    const user = onlineUsers[socket.id];
    if (!user || !rooms[roomId]) return;

    // Leave previous room
    if (user.currentRoom && user.currentRoom !== roomId) {
      socket.leave(user.currentRoom);
      const leaveMsg = systemMessage(
        user.currentRoom,
        `${user.username} left the room.`,
      );
      io.to(user.currentRoom).emit("receive-message", leaveMsg);

      // Clear typing if any
      if (typingUsers[user.currentRoom]?.[user.username]) {
        clearTimeout(typingUsers[user.currentRoom][user.username]);
        delete typingUsers[user.currentRoom][user.username];
        emitTypingUpdate(user.currentRoom);
      }
    }

    socket.join(roomId);
    user.currentRoom = roomId;
    user.lastSeen = new Date().toISOString();

    // Send latest room history
    const history = messages[roomId] || [];
    const recentMessages = history.slice(-HISTORY_PAGE_SIZE);
    socket.emit("room-history", {
      roomId,
      messages: recentMessages,
      hasMore: history.length > recentMessages.length,
    });

    // Broadcast join message
    const joinMsg = systemMessage(roomId, `${user.username} joined the room.`);
    io.to(roomId).emit("receive-message", joinMsg);

    broadcastPresence();
    console.log(`[ROOM] ${user.username} → ${roomId}`);
  });

  // ── send-message ────────────────────────────────────────────────────────────
  socket.on("send-message", ({ text, roomId, replyTo }) => {
    const user = onlineUsers[socket.id];
    if (!user || !rooms[roomId]) return;

    text = (text || "").trim().slice(0, 500);
    if (!text) return;

    const msg = {
      id: uuidv4(),
      text,
      sender: user.username,
      senderId: user.id,
      timestamp: new Date().toISOString(),
      roomId,
      reactions: {},
      replyTo: replyTo || null,
      isSystem: false,
    };

    if (!messages[roomId]) messages[roomId] = [];
    messages[roomId].push(msg);

    // Stop typing on send
    if (typingUsers[roomId]?.[user.username]) {
      clearTimeout(typingUsers[roomId][user.username]);
      delete typingUsers[roomId][user.username];
      emitTypingUpdate(roomId);
    }

    io.to(roomId).emit("receive-message", msg);
    user.lastSeen = new Date().toISOString();
  });

  // ── load-history ───────────────────────────────────────────────────────────
  socket.on("load-history", ({ roomId, beforeId }) => {
    const user = onlineUsers[socket.id];
    if (!user || !rooms[roomId] || !messages[roomId]) return;

    const history = messages[roomId];
    const beforeIndex = history.findIndex((msg) => msg.id === beforeId);
    if (beforeIndex <= 0) {
      socket.emit("room-history", {
        roomId,
        messages: [],
        hasMore: false,
      });
      return;
    }

    const start = Math.max(0, beforeIndex - HISTORY_PAGE_SIZE);
    const olderMessages = history.slice(start, beforeIndex);
    socket.emit("room-history", {
      roomId,
      messages: olderMessages,
      hasMore: start > 0,
    });
  });

  // ── typing-start / typing-stop ──────────────────────────────────────────────
  socket.on("typing-start", ({ roomId }) => {
    const user = onlineUsers[socket.id];
    if (!user || !rooms[roomId]) return;

    if (!typingUsers[roomId]) typingUsers[roomId] = {};

    // Clear existing timeout
    if (typingUsers[roomId][user.username]) {
      clearTimeout(typingUsers[roomId][user.username]);
    }

    typingUsers[roomId][user.username] = setTimeout(() => {
      delete typingUsers[roomId][user.username];
      emitTypingUpdate(roomId);
    }, 3000);

    emitTypingUpdate(roomId);
  });

  socket.on("typing-stop", ({ roomId }) => {
    const user = onlineUsers[socket.id];
    if (!user || !typingUsers[roomId]) return;

    if (typingUsers[roomId][user.username]) {
      clearTimeout(typingUsers[roomId][user.username]);
      delete typingUsers[roomId][user.username];
    }
    emitTypingUpdate(roomId);
  });

  function emitTypingUpdate(roomId) {
    const typers = Object.keys(typingUsers[roomId] || {});
    io.to(roomId).emit("typing-update", { roomId, typers });
  }

  // ── add-reaction / remove-reaction ─────────────────────────────────────────
  socket.on("add-reaction", ({ messageId, roomId, emoji }) => {
    const user = onlineUsers[socket.id];
    if (!user || !messages[roomId]) return;

    const msg = messages[roomId].find((m) => m.id === messageId);
    if (!msg) return;

    if (!msg.reactions[emoji]) msg.reactions[emoji] = [];

    const idx = msg.reactions[emoji].indexOf(user.username);
    if (idx === -1) {
      msg.reactions[emoji].push(user.username);
    } else {
      msg.reactions[emoji].splice(idx, 1);
      if (msg.reactions[emoji].length === 0) delete msg.reactions[emoji];
    }

    io.to(roomId).emit("reaction-update", {
      messageId,
      reactions: msg.reactions,
    });
  });

  // ── disconnect ──────────────────────────────────────────────────────────────
  socket.on("disconnect", (reason) => {
    const user = onlineUsers[socket.id];
    if (user) {
      console.log(`[DISCONNECT] ${user.username} — ${reason}`);

      if (user.currentRoom) {
        const leaveMsg = systemMessage(
          user.currentRoom,
          `${user.username} disconnected.`,
        );
        io.to(user.currentRoom).emit("receive-message", leaveMsg);

        // Clean typing
        if (typingUsers[user.currentRoom]?.[user.username]) {
          clearTimeout(typingUsers[user.currentRoom][user.username]);
          delete typingUsers[user.currentRoom][user.username];
          emitTypingUpdate(user.currentRoom);
        }
      }

      delete onlineUsers[socket.id];
      broadcastPresence();
    }
  });
});

// ─── Start ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n🚀 Chat server running on http://localhost:${PORT}`);
  console.log(`📡 Socket.io ready | Rooms: ${Object.keys(rooms).join(", ")}\n`);
});
