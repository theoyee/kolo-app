export const runtime = 'nodejs';

import { requireAuth, requireTenant } from '../../../../../lib/api/auth';
import { jsonResponse, withApiHandler } from '../../../../../lib/api/http';
import { paymentService } from '../../../../../lib/kolo/modules/payments/payment.service';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    const result = await paymentService.getBusinessBankDetails(tenant.businessId);
    return jsonResponse({ success: true, data: result }, 200);
  });
}
