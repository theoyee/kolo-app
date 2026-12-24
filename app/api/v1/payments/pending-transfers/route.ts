export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../lib/api/auth';
import { getQueryObject, jsonResponse, withApiHandler } from '../../../../../lib/api/http';
import { paymentService } from '../../../../../lib/kolo/modules/payments/payment.service';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'payments:manage');
    const result = await paymentService.listPendingTransfers(
      tenant.businessId,
      getQueryObject(request)
    );
    return jsonResponse({ success: true, data: result.items, meta: result.meta }, 200);
  });
}
