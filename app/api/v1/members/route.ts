export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../lib/api/auth';
import { jsonResponse, withApiHandler } from '../../../../lib/api/http';
import { memberService } from '../../../../lib/kolo/modules/members/member.service';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'members:read');
    const result = await memberService.listMembers(tenant.businessId);
    return jsonResponse({ success: true, data: result }, 200);
  });
}
