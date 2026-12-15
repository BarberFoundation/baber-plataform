import { delay, HttpResponse, type JsonBodyType } from 'msw';
import { API_BASE_URL } from './config';

export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

/** Delay artificial de 100–300ms para imitar latência de rede. */
export function mockLatency(): Promise<void> {
  const ms = 100 + Math.floor(Math.random() * 201);
  return delay(ms);
}

export function jsonResponse<T extends JsonBodyType>(data: T, status = 200): Response {
  return HttpResponse.json(data, { status });
}

export function noContent(): Response {
  return new HttpResponse(null, { status: 204 });
}

export function errorResponse(status: number, message: string): Response {
  return HttpResponse.json({ message }, { status });
}

export async function readJsonBody<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    return {} as T;
  }
}

export function newId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
