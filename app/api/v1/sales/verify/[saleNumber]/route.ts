export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../../lib/api/auth';
import { jsonResponse, withApiHandler } from '../../../../../../lib/api/http';
import { receiptService } from '../../../../../../lib/kolo/modules/sales/receipt.service';

type RouteContext = { params: Promise<{ saleNumber: string }> };

export async function GET(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { saleNumber } = await context.params;
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'sales:read');
    const result = await receiptService.verifyReceiptData(tenant.businessId, saleNumber);
    return jsonResponse({ success: true, data: result }, 200);
  });
}
