export const runtime = 'nodejs';

import { requireAuth } from '../../../../../lib/api/auth';
import { jsonResponse, withApiHandler } from '../../../../../lib/api/http';
import { authService } from '../../../../../lib/kolo/modules/auth/auth.service';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const result = await authService.getProfile(user.userId);
    return jsonResponse({ success: true, data: result }, 200);
  });
}
