export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../lib/api/auth';
import { getQueryObject, jsonResponse, parseJsonBody, withApiHandler } from '../../../../lib/api/http';
import { checkIdempotency, getIdempotencyKey, saveIdempotency } from '../../../../lib/api/idempotency';
import { saleService } from '../../../../lib/kolo/modules/sales/sale.service';
import { createSaleSchema } from '../../../../lib/kolo/modules/sales/sale.schemas';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'sales:read');
    const result = await saleService.listSales(tenant.businessId, getQueryObject(request));
    return jsonResponse({ success: true, data: result.items, meta: result.meta }, 200);
  });
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'sales:create');
    const idempotencyKey = getIdempotencyKey(request);
    const replay = checkIdempotency(tenant.businessId, idempotencyKey);
    if (replay) return replay;

    const body = await parseJsonBody(request);
    const input = createSaleSchema.parse(body);
    const result = await saleService.createSale(
      tenant.businessId,
      tenant.memberId,
      user.userId,
      input,
      idempotencyKey
    );
    const payload = { success: true, message: 'Sale completed successfully', data: result };
    saveIdempotency(tenant.businessId, idempotencyKey, 201, payload);
    return jsonResponse(payload, 201);
  });
}
