import { v4 as uuidv4 } from "uuid";
import { prisma } from "../lib/db.js";
import type { SessionConfigDto } from "../types/index.js";
import { safeJsonParse } from "../utils/serialize.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(uuid: string): boolean {
  return UUID_REGEX.test(uuid);
}

function toSessionDto(session: {
  uuid: string;
  isListening: boolean;
  lastActiveAt: Date;
  inactivityMinutes: number;
  responseContent: string;
  responseHeaders: string;
  statusCode: number;
}): SessionConfigDto {
  return {
    uuid: session.uuid,
    isListening: session.isListening,
    lastActiveAt: session.lastActiveAt.getTime(),
    inactivityMinutes: session.inactivityMinutes,
    responseContent: session.responseContent,
    responseHeaders: safeJsonParse(session.responseHeaders, {}),
    statusCode: session.statusCode,
  };
}

export async function createSession(): Promise<SessionConfigDto> {
  const uuid = uuidv4();
  const session = await prisma.session.create({
    data: { uuid },
  });
  return toSessionDto(session);
}

export async function getOrCreateSession(uuid: string): Promise<SessionConfigDto | null> {
  if (!isValidUuid(uuid)) return null;

  let session = await prisma.session.findUnique({ where: { uuid } });
  if (!session) {
    session = await prisma.session.create({ data: { uuid } });
  }
  return toSessionDto(session);
}

export async function touchSession(uuid: string): Promise<void> {
  await prisma.session.update({
    where: { uuid },
    data: { lastActiveAt: new Date() },
  });
}

export async function updateSessionConfig(
  uuid: string,
  data: Partial<{
    isListening: boolean;
    responseContent: string;
    responseHeaders: Record<string, unknown>;
    statusCode: number;
    inactivityMinutes: number;
  }>
): Promise<SessionConfigDto | null> {
  const session = await prisma.session.findUnique({ where: { uuid } });
  if (!session) return null;

  const updated = await prisma.session.update({
    where: { uuid },
    data: {
      ...(data.isListening !== undefined && { isListening: data.isListening }),
      ...(data.responseContent !== undefined && { responseContent: data.responseContent }),
      ...(data.responseHeaders !== undefined && {
        responseHeaders: JSON.stringify(data.responseHeaders),
      }),
      ...(data.statusCode !== undefined && { statusCode: data.statusCode }),
      ...(data.inactivityMinutes !== undefined && { inactivityMinutes: data.inactivityMinutes }),
      lastActiveAt: new Date(),
    },
  });
  return toSessionDto(updated);
}

export async function getInactiveSessions(): Promise<string[]> {
  const now = Date.now();
  const sessions = await prisma.session.findMany({
    where: { isListening: true },
    select: { uuid: true, lastActiveAt: true, inactivityMinutes: true },
  });
  return sessions
    .filter((s) => now - s.lastActiveAt.getTime() > s.inactivityMinutes * 60 * 1000)
    .map((s) => s.uuid);
}

export async function stopListening(uuid: string): Promise<void> {
  await prisma.session.update({
    where: { uuid },
    data: { isListening: false },
  });
}
