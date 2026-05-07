import React from "react";
import { useAuth } from "../context/AppProviders";
import { getAvatarGradient, getInitials } from "../utils/helpers";

const ROOM_ICONS = {
  general: "🌐",
  random: "🎲",
  techtalk: "💻",
};

export default function Sidebar({
  rooms,
  currentRoom,
  onRoomSelect,
  onlineUsers,
  unreadCounts,
}) {
  const { user, logout } = useAuth();

  return (
    <aside className="flex flex-col w-72 min-w-[220px] bg-night-900 border-r border-night-700 h-screen md:sticky md:top-0 md:h-screen">
      {/* Brand */}
      <div className="px-4 py-4 border-b border-night-700">
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, #9b5de5, #00bbf9)" }}
          >
            <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-white">
              <path
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className="font-display font-bold text-white text-sm tracking-wide">
            Aether Chat
          </span>
        </div>
      </div>

      {/* Rooms */}
      <div className="px-3 py-3 flex-1 overflow-y-auto overscroll-contain">
        <p className="text-xs font-semibold text-night-500 uppercase tracking-widest mb-2 px-1">
          Rooms
        </p>
        <nav className="space-y-0.5">
          {rooms.map((room) => {
            const isActive = currentRoom === room.id;
            const unread = unreadCounts?.[room.id] || 0;
            return (
              <button
                key={room.id}
                onClick={() => onRoomSelect(room.id)}
                className={`room-item w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all group ${
                  isActive
                    ? "active text-white"
                    : "text-night-400 hover:text-night-200 hover:bg-night-800"
                }`}
              >
                <span className="text-base">{ROOM_ICONS[room.id] || "💬"}</span>
                <span className="text-sm font-medium flex-1 truncate">
                  # {room.name}
                </span>
                {!isActive && unread > 0 && (
                  <span
                    className="text-xs font-bold px-1.5 py-0.5 rounded-full text-white"
                    style={{
                      background: "#9b5de5",
                      minWidth: "18px",
                      textAlign: "center",
                    }}
                  >
                    {unread > 99 ? "99+" : unread}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Online Users */}
        <div className="mt-6">
          <p className="text-xs font-semibold text-night-500 uppercase tracking-widest mb-2 px-1">
            Online — {onlineUsers.length}
          </p>
          <div className="space-y-0.5">
            {onlineUsers.map((u) => (
              <div
                key={u.id}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl"
              >
                <div className="relative flex-shrink-0">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
                    style={{ background: getAvatarGradient(u.username) }}
                  >
                    {getInitials(u.username)}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-night-900 bg-aurora-green" />
                </div>
                <span
                  className={`text-xs truncate max-w-[120px] ${u.id === user?.id ? "text-white font-semibold" : "text-night-300"}`}
                >
                  {u.username}
                  {u.id === user?.id ? " (you)" : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* User footer */}
      <div className="px-3 py-3 border-t border-night-700">
        <div className="flex items-center gap-2.5 px-2 py-2 rounded-xl bg-night-800">
          <div className="relative flex-shrink-0">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
              style={{
                background: user ? getAvatarGradient(user.username) : "#9b5de5",
              }}
            >
              {user ? getInitials(user.username) : "?"}
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-night-800 bg-aurora-green" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-white truncate">
              {user?.username}
            </p>
            <p className="text-xs text-night-500">Online</p>
          </div>
          <button
            onClick={logout}
            className="text-night-500 hover:text-aurora-pink transition-colors p-1 rounded"
            title="Logout"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="w-4 h-4"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
