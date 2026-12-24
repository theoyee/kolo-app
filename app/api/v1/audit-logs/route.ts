export const runtime = 'nodejs';

import { requireAuth, requirePermission, requireTenant } from '../../../../lib/api/auth';
import { getQueryObject, jsonResponse, withApiHandler } from '../../../../lib/api/http';
import prisma from '../../../../lib/kolo/db/prisma';
import { formatPaginatedResult, getPaginationParams } from '../../../../lib/kolo/utils';

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const user = requireAuth(request);
    const tenant = await requireTenant(request, user);
    requirePermission(tenant, 'audit:read');
    const query = getQueryObject(request);
    const { page, limit, skip, take } = getPaginationParams(query);

    const where: any = { businessId: tenant.businessId };
    if (query.action) where.action = query.action;
    if (query.entity) where.entity = query.entity;

    const [total, logs] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        skip,
        take,
        include: {
          user: { select: { firstName: true, lastName: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return jsonResponse(
      {
        success: true,
        data: logs,
        meta: formatPaginatedResult(logs, total, page, limit).meta,
      },
      200
    );
  });
}
