export const runtime = 'nodejs';

import { jwtSigner } from '../../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../lib/api/http';
import { authService } from '../../../../../lib/kolo/modules/auth/auth.service';
import { refreshTokenSchema } from '../../../../../lib/kolo/modules/auth/auth.schemas';

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const body = await parseJsonBody(request);
    const input = refreshTokenSchema.parse(body);
    const result = await authService.refreshToken(input, jwtSigner);
    return jsonResponse(
      { success: true, message: 'Token refreshed successfully', data: result },
      200
    );
  });
}
