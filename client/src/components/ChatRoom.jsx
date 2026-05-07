import React, { useEffect, useRef, useState, useCallback } from "react";
import { useAuth, useSocket } from "../context/AppProviders";
import { useMessages } from "../hooks/useMessages";
import MessageBubble from "./MessageBubble";
import MessageInput from "./MessageInput";
import TypingIndicator from "./TypingIndicator";
import ConnectionStatus from "./ConnectionStatus";

const ROOM_NAMES = {
  general: "General",
  random: "Random",
  techtalk: "Tech Talk",
};
const ROOM_DESCS = {
  general: "The main room. Welcome!",
  random: "Anything goes.",
  techtalk: "Discuss tech, tools, and code.",
};
const ROOM_ICONS = { general: "🌐", random: "🎲", techtalk: "💻" };

export default function ChatRoom({ currentRoom, onlineUsers }) {
  const { user } = useAuth();
  const { socket, connectionStatus } = useSocket();
  const {
    messagesByRoom,
    replyingTo,
    loadHistory,
    receiveMessage,
    updateReactions,
    setReplyingTo,
    clearReplyingTo,
  } = useMessages();

  const [typingUsers, setTypingUsers] = useState([]); // string[] of usernames
  const [hasMoreHistory, setHasMoreHistory] = useState(true);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const bottomRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const previousScrollHeightRef = useRef(null);
  const [autoScroll, setAutoScroll] = useState(true);

  const messages = messagesByRoom[currentRoom] || [];

  // ── Socket listeners ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    const onHistory = ({ roomId, messages: msgs, hasMore }) => {
      if (roomId !== currentRoom) return;
      const el = messagesContainerRef.current;
      const shouldPrepend = messages.length > 0 && msgs.length > 0;
      if (shouldPrepend && el) {
        previousScrollHeightRef.current = el.scrollHeight;
      }

      loadHistory(roomId, msgs, shouldPrepend);
      setHasMoreHistory(Boolean(hasMore));
      setIsLoadingHistory(false);
    };
    const onMessage = (msg) => {
      receiveMessage(msg);
    };
    const onTyping = ({ roomId, typers }) => {
      if (roomId === currentRoom) setTypingUsers(typers);
    };
    const onReaction = ({ messageId, reactions }) => {
      updateReactions(messageId, reactions, currentRoom);
    };

    socket.on("room-history", onHistory);
    socket.on("receive-message", onMessage);
    socket.on("typing-update", onTyping);
    socket.on("reaction-update", onReaction);

    return () => {
      socket.off("room-history", onHistory);
      socket.off("receive-message", onMessage);
      socket.off("typing-update", onTyping);
      socket.off("reaction-update", onReaction);
    };
  }, [
    socket,
    currentRoom,
    loadHistory,
    messages.length,
    receiveMessage,
    updateReactions,
  ]);

  // Reset typing and history when room changes
  useEffect(() => {
    setTypingUsers([]);
    setHasMoreHistory(true);
    setIsLoadingHistory(false);
  }, [currentRoom]);

  const loadMoreHistory = useCallback(() => {
    if (
      !socket ||
      !currentRoom ||
      isLoadingHistory ||
      !hasMoreHistory ||
      messages.length === 0
    ) {
      return;
    }

    const el = messagesContainerRef.current;
    if (el) previousScrollHeightRef.current = el.scrollHeight;
    setIsLoadingHistory(true);
    socket.emit("load-history", {
      roomId: currentRoom,
      beforeId: messages[0].id,
    });
  }, [socket, currentRoom, hasMoreHistory, isLoadingHistory, messages]);

  // ── Auto-scroll ───────────────────────────────────────────────────────────
  const handleScroll = useCallback(() => {
    const el = messagesContainerRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    setAutoScroll(atBottom);

    if (el.scrollTop < 100 && hasMoreHistory && !isLoadingHistory) {
      loadMoreHistory();
    }
  }, [hasMoreHistory, isLoadingHistory, loadMoreHistory]);

  useEffect(() => {
    const el = messagesContainerRef.current;
    if (previousScrollHeightRef.current && el) {
      el.scrollTop = el.scrollHeight - previousScrollHeightRef.current;
      previousScrollHeightRef.current = null;
      return;
    }

    if (autoScroll) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, autoScroll]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleSend = useCallback(
    (text, replyToId) => {
      if (!socket || !currentRoom) return;
      socket.emit("send-message", {
        text,
        roomId: currentRoom,
        replyTo: replyToId || null,
      });
    },
    [socket, currentRoom],
  );

  const handleTypingStart = useCallback(() => {
    if (!socket || !currentRoom) return;
    socket.emit("typing-start", { roomId: currentRoom });
  }, [socket, currentRoom]);

  const handleTypingStop = useCallback(() => {
    if (!socket || !currentRoom) return;
    socket.emit("typing-stop", { roomId: currentRoom });
  }, [socket, currentRoom]);

  const handleReact = useCallback(
    (messageId, emoji) => {
      if (!socket || !currentRoom) return;
      socket.emit("add-reaction", { messageId, roomId: currentRoom, emoji });
    },
    [socket, currentRoom],
  );

  if (!currentRoom) {
    return (
      <div className="flex-1 flex items-center justify-center bg-night-950">
        <div className="text-center space-y-3">
          <div className="text-5xl">💬</div>
          <p className="text-night-400 font-medium">
            Select a room to start chatting
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex min-h-0 flex-col min-w-0 bg-night-950/80 backdrop-blur-sm">
      {/* Connection banner */}
      <ConnectionStatus status={connectionStatus} />

      {/* Room header */}
      <div className="flex items-center gap-3 px-5 py-3.5 border-b border-night-700 bg-night-900/50 backdrop-blur-sm flex-shrink-0">
        <span className="text-xl">{ROOM_ICONS[currentRoom] || "💬"}</span>
        <div>
          <h2 className="font-semibold text-white text-sm">
            # {ROOM_NAMES[currentRoom] || currentRoom}
          </h2>
          <p className="text-xs text-night-500">
            {ROOM_DESCS[currentRoom]} · {onlineUsers.length} online
          </p>
        </div>
        <div className="ml-auto flex items-center gap-1">
          {onlineUsers.slice(0, 5).map((u) => (
            <div
              key={u.id}
              className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold border-2 border-night-900 -ml-1 first:ml-0"
              style={{
                background: `linear-gradient(135deg, #9b5de5, #00bbf9)`,
              }}
              title={u.username}
            >
              {u.username.slice(0, 1).toUpperCase()}
            </div>
          ))}
          {onlineUsers.length > 5 && (
            <span className="text-xs text-night-500 ml-1">
              +{onlineUsers.length - 5}
            </span>
          )}
        </div>
      </div>

      {/* Messages */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-y-auto py-4 space-y-0.5"
      >
        {isLoadingHistory && (
          <div className="text-center text-xs text-night-500 py-2">
            Loading older messages…
          </div>
        )}
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center px-8 pt-16 space-y-3">
            <span className="text-5xl">{ROOM_ICONS[currentRoom] || "💬"}</span>
            <p className="text-white font-semibold text-lg">
              Welcome to #{ROOM_NAMES[currentRoom]}!
            </p>
            <p className="text-night-500 text-sm max-w-xs">
              {ROOM_DESCS[currentRoom]} Be the first to say something!
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            onReact={handleReact}
            onReply={setReplyingTo}
            allMessages={messages}
          />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Scroll-to-bottom button */}
      {!autoScroll && (
        <button
          onClick={() => {
            setAutoScroll(true);
            bottomRef.current?.scrollIntoView({ behavior: "smooth" });
          }}
          className="absolute bottom-28 right-6 w-9 h-9 rounded-full flex items-center justify-center shadow-xl transition-all animate-fade-in z-10"
          style={{ background: "linear-gradient(135deg, #9b5de5, #00bbf9)" }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="w-4 h-4 text-white"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <path
              d="M19 9l-7 7-7-7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}

      {/* Typing indicator */}
      <TypingIndicator typers={typingUsers} currentUser={user?.username} />

      {/* Input */}
      <MessageInput
        onSend={handleSend}
        onTypingStart={handleTypingStart}
        onTypingStop={handleTypingStop}
        replyingTo={replyingTo}
        onCancelReply={clearReplyingTo}
        disabled={connectionStatus !== "connected"}
      />
    </div>
  );
}
