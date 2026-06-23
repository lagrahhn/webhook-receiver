import { prisma } from "../lib/db.js";
import type { RequestRecordDto } from "../types/index.js";
import { safeJsonParse } from "../utils/serialize.js";

function toRequestDto(record: {
  id: string;
  uuid: string;
  timestamp: Date;
  method: string;
  ip: string;
  url: string;
  params: string;
  headers: string;
  body: string;
  responseContent: string;
  responseHeaders: string;
  statusCode: number;
  responseTime: number;
}): RequestRecordDto {
  return {
    id: record.id,
    uuid: record.uuid,
    timestamp: record.timestamp.getTime(),
    method: record.method,
    ip: record.ip,
    url: record.url,
    params: safeJsonParse(record.params, {}),
    headers: safeJsonParse(record.headers, {}),
    body: safeJsonParse(record.body, record.body || ""),
    responseContent: record.responseContent,
    responseHeaders: safeJsonParse(record.responseHeaders, {}),
    statusCode: record.statusCode,
    responseTime: record.responseTime,
  };
}

export async function listRequests(uuid: string, limit = 100): Promise<RequestRecordDto[]> {
  const records = await prisma.requestRecord.findMany({
    where: { uuid },
    orderBy: { timestamp: "desc" },
    take: limit,
  });
  return records.map(toRequestDto);
}

export async function getRequest(id: string, uuid: string): Promise<RequestRecordDto | null> {
  const record = await prisma.requestRecord.findFirst({
    where: { id, uuid },
  });
  return record ? toRequestDto(record) : null;
}

export async function createRequest(data: {
  uuid: string;
  method: string;
  ip: string;
  url: string;
  params: Record<string, unknown>;
  headers: Record<string, unknown>;
  body: unknown;
  responseContent: string;
  responseHeaders: Record<string, unknown>;
  statusCode: number;
  responseTime: number;
}): Promise<RequestRecordDto> {
  const record = await prisma.requestRecord.create({
    data: {
      uuid: data.uuid,
      method: data.method,
      ip: data.ip,
      url: data.url,
      params: JSON.stringify(data.params),
      headers: JSON.stringify(data.headers),
      body: typeof data.body === "string" ? data.body : JSON.stringify(data.body ?? ""),
      responseContent: data.responseContent,
      responseHeaders: JSON.stringify(data.responseHeaders),
      statusCode: data.statusCode,
      responseTime: data.responseTime,
    },
  });
  return toRequestDto(record);
}

export async function clearRequests(uuid: string): Promise<void> {
  await prisma.requestRecord.deleteMany({ where: { uuid } });
}
