import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import type { RequestRecord } from "../types";

interface UseSocketOptions {
  uuid: string | null;
  onNewRequest: (request: RequestRecord) => void;
  onListeningStopped: () => void;
}

export function useSocket({ uuid, onNewRequest, onListeningStopped }: UseSocketOptions): void {
  const socketRef = useRef<Socket | null>(null);
  const onNewRequestRef = useRef(onNewRequest);
  const onListeningStoppedRef = useRef(onListeningStopped);

  onNewRequestRef.current = onNewRequest;
  onListeningStoppedRef.current = onListeningStopped;

  useEffect(() => {
    if (!uuid) return;

    const socket = io({
      path: "/socket.io",
      query: { uuid },
    });

    socketRef.current = socket;
    socket.emit("join", uuid);

    socket.on("new_request", (request: RequestRecord) => {
      onNewRequestRef.current(request);
    });

    socket.on("listening_stopped", () => {
      onListeningStoppedRef.current();
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [uuid]);
}
