export const runtime = 'nodejs';

import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../lib/api/http';
import { authService } from '../../../../../lib/kolo/modules/auth/auth.service';

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const body = await parseJsonBody<{ refreshToken?: string }>(request);
    const result = await authService.logout(body?.refreshToken);
    return jsonResponse(result, 200);
  });
}
