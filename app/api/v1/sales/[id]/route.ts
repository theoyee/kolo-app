export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../lib/api/auth';
import { jsonResponse, withApiHandler } from '../../../../../lib/api/http';
import { saleService } from '../../../../../lib/kolo/modules/sales/sale.service';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { id } = await context.params;
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'sales:read');
    const result = await saleService.getSaleById(tenant.businessId, id);
    return jsonResponse({ success: true, data: result }, 200);
  });
}
