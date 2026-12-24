export const runtime = 'nodejs';

import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../../lib/api/http';
import { paymentService } from '../../../../../../lib/kolo/modules/payments/payment.service';

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const secretHash = request.headers.get('verif-hash') || '';
    const payload = await parseJsonBody(request);
    const result = await paymentService.handleFlutterwaveWebhook(secretHash, payload);
    return jsonResponse(result, 200);
  });
}
