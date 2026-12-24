export const runtime = 'nodejs';

import { requireAuth, requireTenant } from '../../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../lib/api/http';
import { checkIdempotency, getIdempotencyKey, saveIdempotency } from '../../../../../lib/api/idempotency';
import { paymentService } from '../../../../../lib/kolo/modules/payments/payment.service';
import { submitBankTransferSchema } from '../../../../../lib/kolo/modules/payments/payment.schemas';

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    const idempotencyKey = getIdempotencyKey(request);
    const replay = checkIdempotency(tenant.businessId, idempotencyKey);
    if (replay) return replay;

    const body = await parseJsonBody(request);
    const input = submitBankTransferSchema.parse(body);
    const result = await paymentService.submitBankTransfer(
      tenant.businessId,
      input,
      idempotencyKey
    );
    const payload = {
      success: true,
      message: 'Bank transfer receipt submitted. Awaiting admin verification.',
      data: result,
    };
    saveIdempotency(tenant.businessId, idempotencyKey, 201, payload);
    return jsonResponse(payload, 201);
  });
}
