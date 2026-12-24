export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../lib/api/auth';
import { getQueryObject, jsonResponse, parseJsonBody, withApiHandler } from '../../../../lib/api/http';
import { expenseService } from '../../../../lib/kolo/modules/expenses/expense.service';
import { recordExpenseSchema } from '../../../../lib/kolo/modules/expenses/expense.schemas';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'expenses:read');
    const result = await expenseService.listExpenses(tenant.businessId, getQueryObject(request));
    return jsonResponse({ success: true, data: result.items, meta: result.meta }, 200);
  });
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'expenses:manage');
    const body = await parseJsonBody(request);
    const input = recordExpenseSchema.parse(body);
    const result = await expenseService.recordExpense(tenant.businessId, user.userId, input);
    return jsonResponse(
      { success: true, message: 'Expense recorded successfully', data: result },
      201
    );
  });
}
