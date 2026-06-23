import type { Server as HttpServer } from "http";
import { Server } from "socket.io";
import type { RequestRecordDto } from "../types/index.js";

let io: Server | null = null;

export function initSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: true,
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    const uuid = socket.handshake.query.uuid as string | undefined;
    if (uuid) {
      socket.join(`session:${uuid}`);
    }

    socket.on("join", (sessionUuid: string) => {
      socket.join(`session:${sessionUuid}`);
    });
  });

  return io;
}

export function emitNewRequest(uuid: string, request: RequestRecordDto): void {
  io?.to(`session:${uuid}`).emit("new_request", request);
}

export function emitListeningStopped(uuid: string): void {
  io?.to(`session:${uuid}`).emit("listening_stopped", { uuid });
}
