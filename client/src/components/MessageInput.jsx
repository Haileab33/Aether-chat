import React, { useState, useRef, useEffect, useCallback } from "react";
import { debounce } from "../utils/helpers";
import { getInitials, getAvatarGradient } from "../utils/helpers";

const MAX_LENGTH = 500;

export default function MessageInput({
  onSend,
  onTypingStart,
  onTypingStop,
  replyingTo,
  onCancelReply,
  disabled,
}) {
  const [text, setText] = useState("");
  const textareaRef = useRef(null);
  const isTypingRef = useRef(false);

  // Debounced stop
  const debouncedStop = useCallback(
    debounce(() => {
      if (isTypingRef.current) {
        isTypingRef.current = false;
        onTypingStop();
      }
    }, 1500),
    [onTypingStop],
  );

  // Focus textarea when replyingTo changes
  useEffect(() => {
    if (replyingTo) textareaRef.current?.focus();
  }, [replyingTo]);

  const handleChange = (e) => {
    const val = e.target.value;
    if (val.length > MAX_LENGTH) return;
    setText(val);

    // Typing indicator
    if (val.trim() && !isTypingRef.current) {
      isTypingRef.current = true;
      onTypingStart();
    }
    if (!val.trim() && isTypingRef.current) {
      isTypingRef.current = false;
      onTypingStop();
    }
    debouncedStop();

    // Auto-resize
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = "auto";
      ta.style.height = Math.min(ta.scrollHeight, 120) + "px";
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;

    onSend(trimmed, replyingTo?.id || null);
    setText("");
    isTypingRef.current = false;
    onTypingStop();
    if (replyingTo) onCancelReply();

    // Reset height
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const remaining = MAX_LENGTH - text.length;
  const nearLimit = remaining < 50;

  return (
    <div className="px-4 pb-4 pt-2">
      {/* Reply preview */}
      {replyingTo && (
        <div className="mb-2 flex items-start gap-2 bg-night-800 border border-night-600 rounded-xl px-3 py-2 animate-fade-in">
          <div className="flex-1 min-w-0 border-l-2 border-aurora-purple pl-2">
            <p className="text-xs text-aurora-purple font-medium mb-0.5">
              Replying to {replyingTo.sender}
            </p>
            <p className="text-xs text-night-400 truncate">{replyingTo.text}</p>
          </div>
          <button
            onClick={onCancelReply}
            className="text-night-500 hover:text-night-200 transition-colors mt-0.5 flex-shrink-0"
          >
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
          </button>
        </div>
      )}

      {/* Input row */}
      <div className="flex items-end gap-2 bg-night-800 border border-night-700 rounded-2xl px-3 py-2.5 focus-within:border-aurora-purple/60 transition-colors">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder="Send a message…"
          rows={1}
          disabled={disabled}
          className="flex-1 bg-transparent text-night-100 placeholder-night-600 text-sm resize-none focus:outline-none leading-relaxed min-h-[20px] max-h-[120px]"
          style={{ fontFamily: "DM Sans, sans-serif" }}
        />

        <div className="flex items-center gap-2 flex-shrink-0">
          {nearLimit && (
            <span
              className={`text-xs tabular-nums ${remaining <= 0 ? "text-aurora-pink" : "text-night-500"}`}
            >
              {remaining}
            </span>
          )}
          <button
            onClick={handleSend}
            disabled={!text.trim() || disabled}
            className="w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-150 disabled:opacity-30 disabled:cursor-not-allowed"
            style={{
              background: text.trim()
                ? "linear-gradient(135deg, #9b5de5, #00bbf9)"
                : "rgba(62,62,98,0.6)",
              boxShadow: text.trim()
                ? "0 2px 12px rgba(155,93,229,0.4)"
                : "none",
            }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="w-4 h-4 text-white"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                d="M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      <p className="text-xs text-night-700 mt-1.5 text-center">
        <kbd className="px-1 py-0.5 rounded bg-night-800 text-night-600 text-xs border border-night-700">
          Enter
        </kbd>{" "}
        to send ·{" "}
        <kbd className="px-1 py-0.5 rounded bg-night-800 text-night-600 text-xs border border-night-700">
          Shift+Enter
        </kbd>{" "}
        for new line
      </p>
    </div>
  );
}
