export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../lib/api/auth';
import { getQueryObject, jsonResponse, parseJsonBody, withApiHandler } from '../../../../lib/api/http';
import { checkIdempotency, getIdempotencyKey, saveIdempotency } from '../../../../lib/api/idempotency';
import { paymentService } from '../../../../lib/kolo/modules/payments/payment.service';
import { recordPaymentSchema } from '../../../../lib/kolo/modules/payments/payment.schemas';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'payments:read');
    const result = await paymentService.listPayments(tenant.businessId, getQueryObject(request));
    return jsonResponse({ success: true, data: result.items, meta: result.meta }, 200);
  });
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'payments:manage');
    const idempotencyKey = getIdempotencyKey(request);
    const replay = checkIdempotency(tenant.businessId, idempotencyKey);
    if (replay) return replay;

    const body = await parseJsonBody(request);
    const input = recordPaymentSchema.parse(body);
    const result = await paymentService.recordPayment(
      tenant.businessId,
      user.userId,
      input,
      idempotencyKey
    );
    const payload = { success: true, message: 'Payment recorded successfully', data: result };
    saveIdempotency(tenant.businessId, idempotencyKey, 201, payload);
    return jsonResponse(payload, 201);
  });
}
