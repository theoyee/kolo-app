export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../../lib/api/auth';
import { getQueryObject, withApiHandler } from '../../../../../../lib/api/http';
import { receiptService } from '../../../../../../lib/kolo/modules/sales/receipt.service';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { id } = await context.params;
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'sales:read');
    const { download } = getQueryObject(request);
    const { buffer, fileName } = await receiptService.generateReceiptPdf(tenant.businessId, id);
    const disposition = download === 'true' ? 'attachment' : 'inline';

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${disposition}; filename="${fileName}"`,
        'Content-Length': String(buffer.length),
      },
    });
  });
}
