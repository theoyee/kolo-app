export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../../lib/api/auth';
import { jsonResponse, parseJsonBody, withApiHandler } from '../../../../../lib/api/http';
import { productService } from '../../../../../lib/kolo/modules/products/product.service';
import { updateProductSchema } from '../../../../../lib/kolo/modules/products/product.schemas';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { id } = await context.params;
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'products:read');
    const result = await productService.getProductById(tenant.businessId, id);
    return jsonResponse({ success: true, data: result }, 200);
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { id } = await context.params;
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'products:manage');
    const body = await parseJsonBody(request);
    const input = updateProductSchema.parse(body);
    const result = await productService.updateProduct(tenant.businessId, id, user.userId, input);
    return jsonResponse(
      { success: true, message: 'Product updated successfully', data: result },
      200
    );
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  return withApiHandler(async () => {
    const { id } = await context.params;
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'products:manage');
    const result = await productService.deleteProduct(tenant.businessId, id, user.userId);
    return jsonResponse(result, 200);
  });
}
