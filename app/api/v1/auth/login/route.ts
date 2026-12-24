export const runtime = 'nodejs';

import { jwtSigner } from '../../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../lib/api/http';
import { authService } from '../../../../../lib/kolo/modules/auth/auth.service';
import { loginSchema } from '../../../../../lib/kolo/modules/auth/auth.schemas';

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const body = await parseJsonBody(request);
    const input = loginSchema.parse(body);
    const result = await authService.login(input, jwtSigner);
    return jsonResponse(
      { success: true, message: 'Authentication successful', data: result },
      200
    );
  });
}
