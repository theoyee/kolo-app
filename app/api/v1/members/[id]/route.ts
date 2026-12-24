export const runtime = 'nodejs';

import { requireAuth, requireRole, requireTenant } from '../../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../lib/api/http';
import { memberService } from '../../../../../lib/kolo/modules/members/member.service';
import { updateMemberSchema } from '../../../../../lib/kolo/modules/members/member.schemas';

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { id } = await context.params;
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requireRole(tenant, ['OWNER', 'ADMIN']);
    const body = await parseJsonBody(request);
    const input = updateMemberSchema.parse(body);
    const result = await memberService.updateMember(tenant.businessId, id, user.userId, input);
    return jsonResponse(
      { success: true, message: 'Member updated successfully', data: result },
      200
    );
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { id } = await context.params;
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requireRole(tenant, ['OWNER', 'ADMIN']);
    const result = await memberService.removeMember(tenant.businessId, id, user.userId);
    return jsonResponse(result, 200);
  });
}
