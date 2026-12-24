export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../../lib/api/http';
import { paymentService } from '../../../../../../lib/kolo/modules/payments/payment.service';
import { verifyTransferSchema } from '../../../../../../lib/kolo/modules/payments/payment.schemas';

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { id } = await context.params;
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'payments:manage');
    const body = await parseJsonBody(request);
    const input = verifyTransferSchema.parse(body);
    const result = await paymentService.verifyTransferPayment(
      tenant.businessId,
      id,
      user.userId,
      input
    );
    return jsonResponse(
      {
        success: true,
        message:
          input.status === 'SUCCESS'
            ? 'Transfer verified and sale marked PAID'
            : 'Transfer marked as FAILED',
        data: result,
      },
      200
    );
  });
}
