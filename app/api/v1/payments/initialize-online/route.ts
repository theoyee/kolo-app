export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../lib/api/http';
import { paymentService } from '../../../../../lib/kolo/modules/payments/payment.service';
import { initializeOnlinePaymentSchema } from '../../../../../lib/kolo/modules/payments/payment.schemas';

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'payments:manage');
    const body = await parseJsonBody(request);
    const input = initializeOnlinePaymentSchema.parse(body);
    const result = await paymentService.initializeOnlinePayment(tenant.businessId, input);
    return jsonResponse({ success: true, data: result }, 200);
  });
}
