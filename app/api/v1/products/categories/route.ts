export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../lib/api/http';
import { productService } from '../../../../../lib/kolo/modules/products/product.service';
import { createCategorySchema } from '../../../../../lib/kolo/modules/products/product.schemas';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'products:read');
    const result = await productService.listCategories(tenant.businessId);
    return jsonResponse({ success: true, data: result }, 200);
  });
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'categories:manage');
    const body = await parseJsonBody(request);
    const input = createCategorySchema.parse(body);
    const result = await productService.createCategory(tenant.businessId, user.userId, input);
    return jsonResponse(
      { success: true, message: 'Category created successfully', data: result },
      201
    );
  });
}
