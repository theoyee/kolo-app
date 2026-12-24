export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../lib/api/auth';
import { jsonResponse, withApiHandler } from '../../../../../lib/api/http';
import { orderService } from '../../../../../lib/kolo/modules/orders/order.service';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { id } = await context.params;
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'orders:read');
    const result = await orderService.getOrderById(tenant.businessId, id);
    return jsonResponse({ success: true, data: result }, 200);
  });
}
