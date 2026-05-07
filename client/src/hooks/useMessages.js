import { useReducer, useCallback } from "react";

const initialState = {
  messagesByRoom: {}, // { roomId: Message[] }
  replyingTo: null, // Message | null
};

function messagesReducer(state, action) {
  switch (action.type) {
    case "LOAD_HISTORY": {
      const { roomId, messages, prepend } = action.payload;
      const existing = state.messagesByRoom[roomId] || [];
      if (!prepend) {
        return {
          ...state,
          messagesByRoom: {
            ...state.messagesByRoom,
            [roomId]: messages,
          },
        };
      }

      const combined = [...messages, ...existing];
      const unique = [];
      const seen = new Set();
      for (const msg of combined) {
        if (!seen.has(msg.id)) {
          seen.add(msg.id);
          unique.push(msg);
        }
      }
      return {
        ...state,
        messagesByRoom: {
          ...state.messagesByRoom,
          [roomId]: unique,
        },
      };
    }
    case "RECEIVE_MESSAGE": {
      const { message } = action.payload;
      const { roomId } = message;
      const existing = state.messagesByRoom[roomId] || [];
      // Deduplicate by id (optimistic update may have already added it)
      if (existing.find((m) => m.id === message.id)) return state;
      return {
        ...state,
        messagesByRoom: {
          ...state.messagesByRoom,
          [roomId]: [...existing, message],
        },
      };
    }
    case "UPDATE_REACTIONS": {
      const { messageId, reactions, roomId } = action.payload;
      const msgs = state.messagesByRoom[roomId] || [];
      return {
        ...state,
        messagesByRoom: {
          ...state.messagesByRoom,
          [roomId]: msgs.map((m) =>
            m.id === messageId ? { ...m, reactions } : m,
          ),
        },
      };
    }
    case "SET_REPLYING_TO":
      return { ...state, replyingTo: action.payload };
    case "CLEAR_REPLYING_TO":
      return { ...state, replyingTo: null };
    default:
      return state;
  }
}

export function useMessages() {
  const [state, dispatch] = useReducer(messagesReducer, initialState);

  const loadHistory = useCallback((roomId, messages, prepend = false) => {
    dispatch({
      type: "LOAD_HISTORY",
      payload: { roomId, messages, prepend },
    });
  }, []);

  const receiveMessage = useCallback((message) => {
    dispatch({ type: "RECEIVE_MESSAGE", payload: { message } });
  }, []);

  const updateReactions = useCallback((messageId, reactions, roomId) => {
    dispatch({
      type: "UPDATE_REACTIONS",
      payload: { messageId, reactions, roomId },
    });
  }, []);

  const setReplyingTo = useCallback((message) => {
    dispatch({ type: "SET_REPLYING_TO", payload: message });
  }, []);

  const clearReplyingTo = useCallback(() => {
    dispatch({ type: "CLEAR_REPLYING_TO" });
  }, []);

  return {
    messagesByRoom: state.messagesByRoom,
    replyingTo: state.replyingTo,
    loadHistory,
    receiveMessage,
    updateReactions,
    setReplyingTo,
    clearReplyingTo,
  };
}
