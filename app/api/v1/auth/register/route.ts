export const runtime = 'nodejs';

import { jwtSigner } from '../../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../lib/api/http';
import { authService } from '../../../../../lib/kolo/modules/auth/auth.service';
import { registerSchema } from '../../../../../lib/kolo/modules/auth/auth.schemas';

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const body = await parseJsonBody(request);
    const input = registerSchema.parse(body);
    const result = await authService.register(input, jwtSigner);
    return jsonResponse(
      { success: true, message: 'Account successfully registered', data: result },
      201
    );
  });
}
