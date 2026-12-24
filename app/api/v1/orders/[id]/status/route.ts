export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../../lib/api/http';
import { orderService } from '../../../../../../lib/kolo/modules/orders/order.service';
import { updateOrderStatusSchema } from '../../../../../../lib/kolo/modules/orders/order.schemas';

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { id } = await context.params;
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'orders:manage');
    const body = await parseJsonBody(request);
    const input = updateOrderStatusSchema.parse(body);
    const result = await orderService.updateOrderStatus(tenant.businessId, id, user.userId, input);
    return jsonResponse({ success: true, message: 'Order status updated', data: result }, 200);
  });
}
