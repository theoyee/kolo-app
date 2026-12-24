export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../lib/api/auth';
import { jsonResponse, withApiHandler } from '../../../../../lib/api/http';
import { inventoryService } from '../../../../../lib/kolo/modules/inventory/inventory.service';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'inventory:read');
    const result = await inventoryService.getLowStockAlerts(tenant.businessId);
    return jsonResponse({ success: true, data: result }, 200);
  });
}
