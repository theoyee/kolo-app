export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../lib/api/auth';
import { getQueryObject, jsonResponse, withApiHandler } from '../../../../../lib/api/http';
import { inventoryService } from '../../../../../lib/kolo/modules/inventory/inventory.service';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'inventory:read');
    const result = await inventoryService.getMovements(tenant.businessId, getQueryObject(request));
    return jsonResponse({ success: true, data: result.items, meta: result.meta }, 200);
  });
}
