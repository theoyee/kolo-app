export const runtime = 'nodejs';

import { jsonResponse, withApiHandler } from '../../../../../../lib/api/http';
import { paymentService } from '../../../../../../lib/kolo/modules/payments/payment.service';

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const signature = request.headers.get('x-paystack-signature') || '';
    const rawBody = await request.text();
    const payload = rawBody ? JSON.parse(rawBody) : {};
    const result = await paymentService.handlePaystackWebhook(rawBody, signature, payload);
    return jsonResponse(result, 200);
  });
}
