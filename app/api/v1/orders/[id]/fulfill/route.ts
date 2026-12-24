export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../../lib/api/http';
import { orderService } from '../../../../../../lib/kolo/modules/orders/order.service';

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { id } = await context.params;
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'sales:create');
    const body = await parseJsonBody<{ payments?: any[] }>(request);
    const result = await orderService.convertOrderToSale(
      tenant.businessId,
      id,
      tenant.memberId,
      user.userId,
      body?.payments || [{ method: 'CASH', amountKobo: 0 }]
    );
    return jsonResponse(
      { success: true, message: 'Order fulfilled into completed Sale', data: result },
      201
    );
  });
}
