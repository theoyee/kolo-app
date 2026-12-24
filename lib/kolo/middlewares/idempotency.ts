import { saveIdempotency } from '../../api/idempotency';

export function saveIdempotentResponse(
  compositeKey: string,
  statusCode: number,
  payload: unknown
): void {
  const sep = compositeKey.indexOf(':');
  if (sep === -1) {
    saveIdempotency('global', compositeKey, statusCode, payload);
    return;
  }
  const businessId = compositeKey.slice(0, sep);
  const key = compositeKey.slice(sep + 1);
  saveIdempotency(businessId, key, statusCode, payload);
}
