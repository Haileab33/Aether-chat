import React from "react";

export default function ConnectionStatus({ status }) {
  if (status === "connected") return null;

  return (
    <div
      className={`status-bar flex items-center justify-center gap-2 py-2 text-xs font-medium ${
        status === "reconnecting"
          ? "bg-aurora-yellow/20 text-aurora-yellow border-b border-aurora-yellow/30"
          : "bg-aurora-pink/20 text-aurora-pink border-b border-aurora-pink/30"
      }`}
    >
      {status === "reconnecting" ? (
        <>
          <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
          Reconnecting…
        </>
      ) : (
        <>
          <span className="w-2 h-2 rounded-full bg-aurora-pink" />
          Connection lost. Trying to reconnect…
        </>
      )}
    </div>
  );
}
