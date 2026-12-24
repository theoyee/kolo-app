export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../lib/api/auth';
import { getQueryObject, jsonResponse, withApiHandler } from '../../../../../lib/api/http';
import { expenseService } from '../../../../../lib/kolo/modules/expenses/expense.service';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'expenses:read');
    const { startDate, endDate } = getQueryObject(request);
    const result = await expenseService.getExpenseSummary(tenant.businessId, startDate, endDate);
    return jsonResponse({ success: true, data: result }, 200);
  });
}
