import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AppProviders";

export default function LoginScreen() {
  const { login, loginError, setLoginError } = useAuth();
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (loginError) {
      setShake(true);
      setLoading(false);
      setTimeout(() => setShake(false), 500);
    }
  }, [loginError]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed || trimmed.length < 2) {
      setLoginError("Username must be at least 2 characters.");
      setShake(true);
      setTimeout(() => setShake(false), 500);
      return;
    }
    setLoading(true);
    setLoginError(null);
    login(trimmed);
  };

  return (
    <div className="min-h-screen noise-bg flex items-center justify-center bg-night-950 p-4">
      {/* Background aurora blobs */}
      <div
        className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-10 blur-3xl pointer-events-none"
        style={{ background: "radial-gradient(circle, #9b5de5, transparent)" }}
      />
      <div
        className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full opacity-10 blur-3xl pointer-events-none"
        style={{ background: "radial-gradient(circle, #00bbf9, transparent)" }}
      />

      <div
        className={`relative w-full max-w-md transition-all ${shake ? "animate-shake" : ""}`}
        style={{ animation: shake ? "shake 0.4s ease" : undefined }}
      >
        {/* Card */}
        <div
          className="rounded-2xl p-8 border border-night-700 backdrop-blur-sm"
          style={{ background: "rgba(26, 26, 48, 0.9)" }}
        >
          {/* Logo / Title */}
          <div className="text-center mb-8">
            <div
              className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 glow-purple"
              style={{
                background: "linear-gradient(135deg, #9b5de5, #00bbf9)",
              }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="w-8 h-8 text-white"
              >
                <path
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h1 className="text-3xl font-display font-bold gradient-text">
              Aether Chat
            </h1>
            <p className="text-night-400 text-sm mt-1 font-sans">
              Real-time conversations, beautifully.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-night-300 mb-2 tracking-widest uppercase">
                Your Name
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setLoginError(null);
                }}
                placeholder="Enter a username…"
                maxLength={30}
                className="chat-input w-full bg-night-900 border border-night-600 text-night-100 rounded-xl px-4 py-3 font-sans placeholder-night-500 transition-all focus:border-aurora-purple"
                autoFocus
                disabled={loading}
              />
              {loginError && (
                <p className="text-aurora-pink text-xs mt-2 flex items-center gap-1">
                  <span>⚠</span> {loginError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !username.trim()}
              className="w-full py-3 rounded-xl font-semibold text-white transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: "linear-gradient(135deg, #9b5de5, #00bbf9)",
                boxShadow: "0 4px 24px rgba(155, 93, 229, 0.4)",
              }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Connecting…
                </span>
              ) : (
                "Enter Chat →"
              )}
            </button>
          </form>

          <p className="text-center text-night-500 text-xs mt-6">
            No account needed. Just pick a name and jump in.
          </p>
        </div>

        {/* Feature pills */}
        <div className="flex flex-wrap justify-center gap-2 mt-6">
          {["🔴 Live", "💬 Multi-room", "⚡ Instant", "😊 Reactions"].map(
            (f) => (
              <span
                key={f}
                className="text-xs px-3 py-1 rounded-full bg-night-800 text-night-400 border border-night-700"
              >
                {f}
              </span>
            ),
          )}
        </div>
      </div>

      <style>{`
        @keyframes shake {
          0%,100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(8px); }
          60% { transform: translateX(-5px); }
          80% { transform: translateX(5px); }
        }
      `}</style>
    </div>
  );
}
