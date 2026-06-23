import axios from "axios";
import type { RequestRecord, SessionConfig } from "../types";

const api = axios.create({
  baseURL: "/api",
});

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export async function createSession(): Promise<SessionConfig> {
  const { data } = await api.post<ApiResponse<SessionConfig>>("/sessions");
  return data.data;
}

export async function getSession(uuid: string): Promise<SessionConfig> {
  const { data } = await api.get<ApiResponse<SessionConfig>>(`/sessions/${uuid}`);
  return data.data;
}

export async function updateSession(
  uuid: string,
  payload: Partial<Pick<SessionConfig, "isListening" | "responseContent" | "responseHeaders" | "statusCode" | "inactivityMinutes">>
): Promise<SessionConfig> {
  const { data } = await api.patch<ApiResponse<SessionConfig>>(`/sessions/${uuid}`, payload);
  return data.data;
}

export async function listRequests(uuid: string): Promise<RequestRecord[]> {
  const { data } = await api.get<ApiResponse<RequestRecord[]>>(`/sessions/${uuid}/requests`);
  return data.data;
}

export async function clearRequests(uuid: string): Promise<void> {
  const { data } = await api.delete<ApiResponse<unknown>>(`/sessions/${uuid}/requests`);
  if (!data.success) {
    throw new Error(data.message || "清空失败");
  }
}
