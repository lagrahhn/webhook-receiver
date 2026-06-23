import cron from "node-cron";
import { getInactiveSessions, stopListening } from "./session.service.js";
import { emitListeningStopped } from "./socket.service.js";

export function startAutoCloseJob(): void {
  cron.schedule("* * * * *", async () => {
    try {
      const uuids = await getInactiveSessions();
      for (const uuid of uuids) {
        await stopListening(uuid);
        emitListeningStopped(uuid);
      }
    } catch (err) {
      console.error("[autoClose] scan failed:", err);
    }
  });
}
