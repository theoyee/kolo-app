export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireRole, requireTenant } from '../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../lib/api/http';
import { settingService } from '../../../../lib/kolo/modules/settings/setting.service';
import { updateSettingsSchema } from '../../../../lib/kolo/modules/settings/setting.schemas';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'settings:read');
    const result = await settingService.getSettings(tenant.businessId);
    return jsonResponse({ success: true, data: result }, 200);
  });
}

export async function PATCH(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requireRole(tenant, ['OWNER', 'ADMIN']);
    const body = await parseJsonBody(request);
    const input = updateSettingsSchema.parse(body);
    const result = await settingService.updateSettings(tenant.businessId, user.userId, input);
    return jsonResponse({ success: true, message: 'Business settings updated', data: result }, 200);
  });
}
