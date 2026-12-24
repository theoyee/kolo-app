export const runtime = 'nodejs';

import { requireAuth, requireRole, requireTenant } from '../../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../lib/api/http';
import { memberService } from '../../../../../lib/kolo/modules/members/member.service';
import { addMemberSchema } from '../../../../../lib/kolo/modules/members/member.schemas';

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requireRole(tenant, ['OWNER', 'ADMIN']);
    const body = await parseJsonBody(request);
    const input = addMemberSchema.parse(body);
    const result = await memberService.addMember(tenant.businessId, user.userId, input);
    return jsonResponse(
      { success: true, message: 'Member added to business', data: result },
      201
    );
  });
}
