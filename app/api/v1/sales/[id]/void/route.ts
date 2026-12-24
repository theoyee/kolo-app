export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../../lib/api/http';
import { saleService } from '../../../../../../lib/kolo/modules/sales/sale.service';

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { id } = await context.params;
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'sales:void');
    const body = await parseJsonBody<{ reason?: string }>(request);
    const result = await saleService.voidSale(
      tenant.businessId,
      id,
      user.userId,
      body?.reason || 'Sale voided by administrator'
    );
    return jsonResponse(result, 200);
  });
}
