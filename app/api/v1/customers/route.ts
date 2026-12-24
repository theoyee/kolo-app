export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../lib/api/auth';
import { getQueryObject, jsonResponse, parseJsonBody, withApiHandler } from '../../../../lib/api/http';
import { customerService } from '../../../../lib/kolo/modules/customers/customer.service';
import { createCustomerSchema } from '../../../../lib/kolo/modules/customers/customer.schemas';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'customers:read');
    const result = await customerService.listCustomers(tenant.businessId, getQueryObject(request));
    return jsonResponse({ success: true, data: result.items, meta: result.meta }, 200);
  });
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'customers:manage');
    const body = await parseJsonBody(request);
    const input = createCustomerSchema.parse(body);
    const result = await customerService.createCustomer(tenant.businessId, user.userId, input);
    return jsonResponse(
      { success: true, message: 'Customer registered successfully', data: result },
      201
    );
  });
}
