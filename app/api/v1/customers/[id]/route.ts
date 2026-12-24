export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../lib/api/http';
import { customerService } from '../../../../../lib/kolo/modules/customers/customer.service';
import { updateCustomerSchema } from '../../../../../lib/kolo/modules/customers/customer.schemas';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { id } = await context.params;
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'customers:read');
    const result = await customerService.getCustomerById(tenant.businessId, id);
    return jsonResponse({ success: true, data: result }, 200);
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { id } = await context.params;
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'customers:manage');
    const body = await parseJsonBody(request);
    const input = updateCustomerSchema.parse(body);
    const result = await customerService.updateCustomer(tenant.businessId, id, user.userId, input);
    return jsonResponse(
      { success: true, message: 'Customer updated successfully', data: result },
      200
    );
  });
}
