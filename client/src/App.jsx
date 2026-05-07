import React, { useState, useEffect, useCallback } from "react";
import { useAuth, useSocket } from "./context/AppProviders";
import LoginScreen from "./components/LoginScreen";
import Sidebar from "./components/Sidebar";
import ChatRoom from "./components/ChatRoom";

export default function App() {
  const { user, rooms } = useAuth();
  const { socket } = useSocket();
  const [currentRoom, setCurrentRoom] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // ── Socket: presence + room list ─────────────────────────────────────────
  useEffect(() => {
    if (!socket || !user) return;

    const onPresence = (users) => setOnlineUsers(users);
    const onMessage = (msg) => {
      // Track unread for non-active rooms
      if (!msg.isSystem) {
        setUnreadCounts((prev) => {
          if (msg.roomId === currentRoom) return prev;
          return { ...prev, [msg.roomId]: (prev[msg.roomId] || 0) + 1 };
        });
      }
    };

    socket.on("presence-update", onPresence);
    socket.on("receive-message", onMessage);

    return () => {
      socket.off("presence-update", onPresence);
      socket.off("receive-message", onMessage);
    };
  }, [socket, user, currentRoom]);

  // ── Auto-join General room on login ──────────────────────────────────────
  useEffect(() => {
    if (!socket || !user || rooms.length === 0 || currentRoom) return;

    const general = rooms.find((rm) => rm.id === "general") || rooms[0];
    setCurrentRoom(general.id);
    socket.emit("join-room", { roomId: general.id });
  }, [socket, user, rooms, currentRoom]);

  // ── Room switching ────────────────────────────────────────────────────────
  const handleRoomSelect = useCallback(
    (roomId) => {
      if (!socket || roomId === currentRoom) return;
      setCurrentRoom(roomId);
      socket.emit("join-room", { roomId });
      setUnreadCounts((prev) => ({ ...prev, [roomId]: 0 }));
      setSidebarOpen(false); // close sidebar on mobile after selection
    },
    [socket, currentRoom],
  );

  if (!user) return <LoginScreen />;

  return (
    <div className="relative flex h-screen min-h-screen overflow-hidden bg-night-950 noise-bg">
      {/* Mobile sidebar toggle */}
      <button
        className="md:hidden fixed top-3 left-3 z-50 w-9 h-9 flex items-center justify-center bg-night-800 border border-night-700 rounded-xl text-night-300"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        {sidebarOpen ? (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="w-4 h-4"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              d="M6 18L18 6M6 6l12 12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="w-4 h-4"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              d="M4 6h16M4 12h16M4 18h16"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>

      {/* Sidebar */}
      <div
        className={`
        fixed md:fixed top-0 left-0 z-40 h-full w-72 transition-transform duration-300 ease-in-out
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
      `}
      >
        <Sidebar
          rooms={rooms}
          currentRoom={currentRoom}
          onRoomSelect={handleRoomSelect}
          onlineUsers={onlineUsers}
          unreadCounts={unreadCounts}
        />
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="md:hidden fixed inset-0 z-30 bg-night-950/70 backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main chat area */}
      <div className="flex-1 min-h-0 min-w-0 relative md:ml-72">
        <ChatRoom currentRoom={currentRoom} onlineUsers={onlineUsers} />
      </div>
    </div>
  );
}
