export const runtime = 'nodejs';

import { requireAuth, requireRole, requireTenant } from '../../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../lib/api/http';
import { businessService } from '../../../../../lib/kolo/modules/businesses/business.service';
import { updateBusinessSchema } from '../../../../../lib/kolo/modules/businesses/business.schemas';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { id } = await context.params;
    const user = requireAuth(request);
    await requireTenant(request, user, id);
    const result = await businessService.getBusinessById(id, user.userId);
    return jsonResponse({ success: true, data: result }, 200);
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { id } = await context.params;
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user, id);
    requireRole(tenant, ['OWNER', 'ADMIN']);
    const body = await parseJsonBody(request);
    const input = updateBusinessSchema.parse(body);
    const result = await businessService.updateBusiness(id, user.userId, input);
    return jsonResponse(
      { success: true, message: 'Business updated successfully', data: result },
      200
    );
  });
}
