export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../lib/api/auth';
import { getQueryObject, jsonResponse, withApiHandler } from '../../../../../lib/api/http';
import { reportService } from '../../../../../lib/kolo/modules/reports/report.service';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'reports:read');
    const { startDate, endDate } = getQueryObject(request);
    const result = await reportService.getProfitLoss(tenant.businessId, startDate, endDate);
    return jsonResponse({ success: true, data: result }, 200);
  });
}
