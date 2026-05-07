import React from "react";

export default function TypingIndicator({ typers, currentUser }) {
  // Exclude self
  const others = typers.filter((name) => name !== currentUser);
  if (others.length === 0) return <div className="h-6" />;

  let label;
  if (others.length === 1) label = `${others[0]} is typing`;
  else if (others.length === 2)
    label = `${others[0]} and ${others[1]} are typing`;
  else label = `${others[0]} and ${others.length - 1} others are typing`;

  return (
    <div className="flex items-center gap-2 px-5 py-1 h-6 animate-fade-in">
      <div className="flex gap-1 items-center">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
      <span className="text-xs text-night-500 italic">{label}…</span>
    </div>
  );
}
