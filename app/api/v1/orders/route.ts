export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../lib/api/auth';
import { getQueryObject, jsonResponse, parseJsonBody, withApiHandler } from '../../../../lib/api/http';
import { orderService } from '../../../../lib/kolo/modules/orders/order.service';
import { createOrderSchema } from '../../../../lib/kolo/modules/orders/order.schemas';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'orders:read');
    const result = await orderService.listOrders(tenant.businessId, getQueryObject(request));
    return jsonResponse({ success: true, data: result.items, meta: result.meta }, 200);
  });
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'orders:manage');
    const body = await parseJsonBody(request);
    const input = createOrderSchema.parse(body);
    const result = await orderService.createOrder(tenant.businessId, user.userId, input);
    return jsonResponse(
      { success: true, message: 'Order quotation created successfully', data: result },
      201
    );
  });
}
