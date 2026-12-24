export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../lib/api/http';
import { inventoryService } from '../../../../../lib/kolo/modules/inventory/inventory.service';
import { adjustStockSchema } from '../../../../../lib/kolo/modules/inventory/inventory.schemas';

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'inventory:adjust');
    const body = await parseJsonBody(request);
    const input = adjustStockSchema.parse(body);
    const result = await inventoryService.adjustStock(tenant.businessId, user.userId, input);
    return jsonResponse(
      { success: true, message: 'Inventory adjusted successfully', data: result },
      200
    );
  });
}
