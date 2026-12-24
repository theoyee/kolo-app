export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../lib/api/auth';
import { getQueryObject, jsonResponse, parseJsonBody, withApiHandler } from '../../../../lib/api/http';
import { productService } from '../../../../lib/kolo/modules/products/product.service';
import { createProductSchema } from '../../../../lib/kolo/modules/products/product.schemas';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'products:read');
    const result = await productService.listProducts(tenant.businessId, getQueryObject(request));
    return jsonResponse({ success: true, data: result.items, meta: result.meta }, 200);
  });
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'products:manage');
    const body = await parseJsonBody(request);
    const input = createProductSchema.parse(body);
    const result = await productService.createProduct(tenant.businessId, user.userId, input);
    return jsonResponse(
      { success: true, message: 'Product created successfully', data: result },
      201
    );
  });
}
