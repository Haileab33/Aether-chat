import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { io } from "socket.io-client";

const AuthContext = createContext(null);
const SocketContext = createContext(null);

export const useAuth = () => useContext(AuthContext);
export const useSocket = () => useContext(SocketContext);

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || "http://localhost:5000";

export function AppProviders({ children }) {
  const [user, setUser] = useState(null);
  const [socket, setSocket] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState("disconnected"); // connected | disconnected | reconnecting
  const [loginError, setLoginError] = useState(null);
  const [rooms, setRooms] = useState([]);

  // Initialize socket once on mount
  useEffect(() => {
    const s = io(SOCKET_URL, {
      autoConnect: false,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      timeout: 10000,
    });

    s.on("connect", () => {
      setConnectionStatus("connected");
      console.log("[Socket] Connected:", s.id);
    });
    s.on("disconnect", () => {
      setConnectionStatus("disconnected");
    });
    s.on("reconnecting", () => {
      setConnectionStatus("reconnecting");
    });
    s.on("reconnect", () => {
      setConnectionStatus("connected");
      // Re-join app after reconnect
      const storedUser = sessionStorage.getItem("chat_username");
      if (storedUser) {
        s.emit("join-app", { username: storedUser });
      }
    });

    setSocket(s);
    return () => s.disconnect();
  }, []);

  const login = useCallback(
    (username) => {
      if (!socket) return;
      setLoginError(null);

      // Listen for result
      socket.once("join-success", ({ user: u, rooms: r }) => {
        setUser(u);
        setRooms(r);
        sessionStorage.setItem("chat_username", username.trim());
      });
      socket.once("join-error", ({ message }) => {
        setLoginError(message);
      });

      if (!socket.connected) socket.connect();
      socket.emit("join-app", { username: username.trim() });
    },
    [socket],
  );

  const logout = useCallback(() => {
    if (socket) socket.disconnect();
    setUser(null);
    sessionStorage.removeItem("chat_username");
    setConnectionStatus("disconnected");
  }, [socket]);

  return (
    <AuthContext.Provider
      value={{ user, login, logout, loginError, setLoginError, rooms }}
    >
      <SocketContext.Provider value={{ socket, connectionStatus }}>
        {children}
      </SocketContext.Provider>
    </AuthContext.Provider>
  );
}
