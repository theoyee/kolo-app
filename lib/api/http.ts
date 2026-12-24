import { handleApiError } from './errors';

export function jsonResponse(data: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const body = JSON.stringify(data, (_key, value) =>
    typeof value === 'bigint' ? Number(value) : value
  );
  const headers = new Headers(extraHeaders);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json; charset=utf-8');
  }
  return new Response(body, { status, headers });
}

export function getQueryObject(request: Request): Record<string, string> {
  const url = new URL(request.url);
  const query: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    query[key] = value;
  });
  return query;
}

export async function parseJsonBody<T = any>(request: Request): Promise<T> {
  const text = await request.text();
  if (!text) return {} as T;
  return JSON.parse(text) as T;
}

export async function withApiHandler(handler: () => Promise<Response>): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    return handleApiError(error);
  }
}
