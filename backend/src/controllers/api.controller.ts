import type { Request, Response } from "express";
import * as requestService from "../services/request.service.js";
import * as sessionService from "../services/session.service.js";
import { paramString } from "../utils/params.js";

export async function createSession(_req: Request, res: Response): Promise<void> {
  const session = await sessionService.createSession();
  res.json({ success: true, data: session });
}

export async function getSession(req: Request, res: Response): Promise<void> {
  const uuid = paramString(req.params.uuid);
  const session = await sessionService.getOrCreateSession(uuid);
  if (!session) {
    res.status(400).json({ success: false, message: "Invalid UUID" });
    return;
  }
  await sessionService.touchSession(uuid);
  res.json({ success: true, data: session });
}

export async function updateSession(req: Request, res: Response): Promise<void> {
  const uuid = paramString(req.params.uuid);
  const { isListening, responseContent, responseHeaders, statusCode, inactivityMinutes } = req.body;

  const session = await sessionService.updateSessionConfig(uuid, {
    ...(isListening !== undefined && { isListening }),
    ...(responseContent !== undefined && { responseContent }),
    ...(responseHeaders !== undefined && { responseHeaders }),
    ...(statusCode !== undefined && { statusCode }),
    ...(inactivityMinutes !== undefined && { inactivityMinutes }),
  });

  if (!session) {
    res.status(404).json({ success: false, message: "Session not found" });
    return;
  }
  res.json({ success: true, data: session });
}

export async function listRequests(req: Request, res: Response): Promise<void> {
  const uuid = paramString(req.params.uuid);
  await sessionService.touchSession(uuid);
  const requests = await requestService.listRequests(uuid);
  res.json({ success: true, data: requests });
}

export async function getRequest(req: Request, res: Response): Promise<void> {
  const uuid = paramString(req.params.uuid);
  const id = paramString(req.params.id);
  const request = await requestService.getRequest(id, uuid);
  if (!request) {
    res.status(404).json({ success: false, message: "Request not found" });
    return;
  }
  res.json({ success: true, data: request });
}

export async function clearRequests(req: Request, res: Response): Promise<void> {
  const uuid = paramString(req.params.uuid);
  await requestService.clearRequests(uuid);
  await sessionService.touchSession(uuid);
  res.json({ success: true });
}
