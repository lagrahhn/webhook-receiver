import type { Request, Response } from "express";
import * as requestService from "../services/request.service.js";
import * as sessionService from "../services/session.service.js";
import { emitNewRequest } from "../services/socket.service.js";
import { paramString } from "../utils/params.js";

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket.remoteAddress || "unknown";
}

export async function handleWebhook(req: Request, res: Response): Promise<void> {
  const uuid = paramString(req.params.uuid);
  const startTime = Date.now();

  if (!sessionService.isValidUuid(uuid)) {
    res.status(404).send("Not Found");
    return;
  }

  const session = await sessionService.getOrCreateSession(uuid);
  if (!session) {
    res.status(404).send("Not Found");
    return;
  }

  if (!session.isListening) {
    res.status(503).send("Webhook listening is stopped");
    return;
  }

  await sessionService.touchSession(uuid);

  const responseHeaders = session.responseHeaders;
  const statusCode = session.statusCode;
  const responseContent = session.responseContent;

  Object.entries(responseHeaders).forEach(([key, value]) => {
    res.setHeader(key, String(value));
  });

  const responseTime = Date.now() - startTime;

  const record = await requestService.createRequest({
    uuid,
    method: req.method,
    ip: getClientIp(req),
    url: req.originalUrl,
    params: { ...req.query, ...req.params } as Record<string, unknown>,
    headers: req.headers as Record<string, unknown>,
    body: req.body,
    responseContent,
    responseHeaders,
    statusCode,
    responseTime,
  });

  emitNewRequest(uuid, record);

  res.status(statusCode).send(responseContent || "");
}
