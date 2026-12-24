export const runtime = 'nodejs';

import { requireAuth } from '../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../lib/api/http';
import { businessService } from '../../../../lib/kolo/modules/businesses/business.service';
import { createBusinessSchema } from '../../../../lib/kolo/modules/businesses/business.schemas';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const result = await businessService.getUserBusinesses(user.userId);
    return jsonResponse({ success: true, data: result }, 200);
  });
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const body = await parseJsonBody(request);
    const input = createBusinessSchema.parse(body);
    const result = await businessService.createBusiness(user.userId, input);
    return jsonResponse(
      { success: true, message: 'Business created successfully', data: result },
      201
    );
  });
}
