export interface RequestRecordDto {
  id: string;
  uuid: string;
  timestamp: number;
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
}

export interface SessionConfigDto {
  uuid: string;
  isListening: boolean;
  lastActiveAt: number;
  inactivityMinutes: number;
  responseContent: string;
  responseHeaders: Record<string, unknown>;
  statusCode: number;
}
