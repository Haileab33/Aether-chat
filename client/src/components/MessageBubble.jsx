import React, { useState } from "react";
import { useAuth } from "../context/AppProviders";
import {
  formatTimestamp,
  getAvatarGradient,
  getInitials,
} from "../utils/helpers";

const EMOJIS = ["👍", "❤️", "😂", "😮", "🔥", "👏"];

export default function MessageBubble({
  message,
  onReact,
  onReply,
  allMessages,
}) {
  const { user } = useAuth();
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const isOwn = message.senderId === user?.id;
  const isSystem = message.isSystem;

  // Find the replied-to message
  const repliedMessage = message.replyTo
    ? allMessages.find((m) => m.id === message.replyTo)
    : null;

  if (isSystem) {
    return (
      <div className="flex justify-center my-2 animate-fade-in">
        <span className="text-xs text-night-500 bg-night-800 px-3 py-1 rounded-full border border-night-700">
          {message.text}
        </span>
      </div>
    );
  }

  const hasReactions =
    message.reactions && Object.keys(message.reactions).length > 0;

  return (
    <div
      className={`message-bubble group flex gap-3 px-4 py-1.5 hover:bg-night-900/40 transition-colors animate-fade-in ${isOwn ? "flex-row-reverse" : ""}`}
    >
      {/* Avatar */}
      <div className="flex-shrink-0 mt-1">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
          style={{ background: getAvatarGradient(message.sender) }}
        >
          {getInitials(message.sender)}
        </div>
      </div>

      {/* Content */}
      <div
        className={`flex flex-col max-w-[75%] min-w-0 ${isOwn ? "items-end" : "items-start"}`}
      >
        {/* Name + time */}
        <div
          className={`flex items-baseline gap-2 mb-1 ${isOwn ? "flex-row-reverse" : ""}`}
        >
          <span
            className="text-xs font-semibold"
            style={{ color: isOwn ? "#9b5de5" : "#00bbf9" }}
          >
            {message.sender}
          </span>
          <span className="text-xs text-night-600">
            {formatTimestamp(message.timestamp)}
          </span>
        </div>

        {/* Reply preview */}
        {repliedMessage && (
          <div
            className={`mb-1.5 px-3 py-1.5 rounded-lg border-l-2 max-w-full ${isOwn ? "border-aurora-purple bg-night-800/60" : "border-aurora-cyan bg-night-800/60"}`}
          >
            <p className="text-xs text-night-400 font-medium mb-0.5">
              {repliedMessage.sender}
            </p>
            <p className="text-xs text-night-400 truncate">
              {repliedMessage.text}
            </p>
          </div>
        )}

        {/* Message bubble */}
        <div
          className="relative px-4 py-2.5 rounded-2xl text-sm leading-relaxed"
          style={
            isOwn
              ? {
                  background:
                    "linear-gradient(135deg, rgba(155,93,229,0.35), rgba(0,187,249,0.2))",
                  border: "1px solid rgba(155,93,229,0.3)",
                  color: "#e0e0ea",
                }
              : {
                  background: "rgba(26, 26, 48, 0.8)",
                  border: "1px solid rgba(62,62,98,0.6)",
                  color: "#c2c2d5",
                }
          }
        >
          <p className="whitespace-pre-wrap break-words">{message.text}</p>

          {/* Message actions (hover) */}
          <div
            className={`message-actions absolute -top-8 ${isOwn ? "left-0" : "right-0"} flex items-center gap-1 bg-night-800 border border-night-600 rounded-xl px-1.5 py-1 shadow-xl z-10`}
          >
            {/* Emoji picker toggle */}
            <button
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className="text-night-400 hover:text-aurora-yellow transition-colors p-1 rounded-lg hover:bg-night-700 text-sm"
              title="React"
            >
              😊
            </button>
            {/* Reply */}
            <button
              onClick={() => onReply(message)}
              className="text-night-400 hover:text-aurora-cyan transition-colors p-1 rounded-lg hover:bg-night-700"
              title="Reply"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="w-3.5 h-3.5"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  d="M3 10h10a8 8 0 018 8v2M3 10l6 6M3 10l6-6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>

          {/* Emoji picker */}
          {showEmojiPicker && (
            <div
              className={`absolute z-20 mt-1 ${isOwn ? "right-0" : "left-0"} top-full bg-night-800 border border-night-600 rounded-xl px-2 py-1.5 flex gap-1 shadow-2xl`}
            >
              {EMOJIS.map((emoji) => {
                const myReaction = message.reactions?.[emoji]?.includes(
                  user?.username,
                );
                return (
                  <button
                    key={emoji}
                    onClick={() => {
                      onReact(message.id, emoji);
                      setShowEmojiPicker(false);
                    }}
                    className={`reaction-btn text-lg p-1 rounded-lg border ${myReaction ? "active border-aurora-purple/50" : "border-transparent hover:bg-night-700"}`}
                  >
                    {emoji}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Reactions display */}
        {hasReactions && (
          <div
            className={`flex flex-wrap gap-1 mt-1.5 ${isOwn ? "justify-end" : "justify-start"}`}
          >
            {Object.entries(message.reactions).map(([emoji, users]) => {
              const iMine = users.includes(user?.username);
              return (
                <button
                  key={emoji}
                  onClick={() => onReact(message.id, emoji)}
                  className={`reaction-btn flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border transition-all ${
                    iMine
                      ? "active border-aurora-purple/50 bg-aurora-purple/15 text-white"
                      : "border-night-600 bg-night-800 text-night-300 hover:border-night-400"
                  }`}
                >
                  <span>{emoji}</span>
                  <span className="font-medium">{users.length}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Click outside to close emoji picker */}
      {showEmojiPicker && (
        <div
          className="fixed inset-0 z-10"
          onClick={() => setShowEmojiPicker(false)}
        />
      )}
    </div>
  );
}
