import { jsonResponse } from './http';

interface IdempotentRecord {
  statusCode: number;
  payload: unknown;
  timestamp: number;
}

const idempotencyStore = new Map<string, IdempotentRecord>();
const TTL_MS = 10 * 60 * 1000;

export function getIdempotencyKey(request: Request): string | undefined {
  return (
    request.headers.get('idempotency-key') ||
    request.headers.get('x-idempotency-key') ||
    undefined
  );
}

export function checkIdempotency(businessId: string, idempotencyKey?: string): Response | null {
  if (!idempotencyKey) return null;
  const cached = idempotencyStore.get(`${businessId}:${idempotencyKey}`);
  if (cached && Date.now() - cached.timestamp < TTL_MS) {
    return jsonResponse(cached.payload, cached.statusCode, {
      'x-cache-lookup': 'HIT',
      'x-idempotency-replay': 'true',
    });
  }
  return null;
}

export function saveIdempotency(
  businessId: string,
  idempotencyKey: string | undefined,
  statusCode: number,
  payload: unknown
): void {
  if (!idempotencyKey) return;
  if (idempotencyStore.size > 2000) {
    const now = Date.now();
    for (const [key, value] of idempotencyStore.entries()) {
      if (now - value.timestamp > TTL_MS) {
        idempotencyStore.delete(key);
      }
    }
  }
  idempotencyStore.set(`${businessId}:${idempotencyKey}`, {
    statusCode,
    payload,
    timestamp: Date.now(),
  });
}
