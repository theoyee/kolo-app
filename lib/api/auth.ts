import crypto from 'crypto';
import prisma from '../kolo/db/prisma';
import { config } from '../kolo/config';
import { BadRequestError, ForbiddenError, UnauthorizedError } from '../kolo/errors';
import { JwtUserPayload, Role, ROLE_PERMISSIONS, TenantContext } from '../kolo/types';

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): Buffer {
  const padLen = (4 - (input.length % 4)) % 4;
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  return Buffer.from(padded, 'base64');
}

function parseExpiresInSeconds(expiresIn: string | number = '1h'): number {
  if (typeof expiresIn === 'number') return expiresIn;
  const match = /^(\d+)([smhd])$/.exec(String(expiresIn).trim());
  if (!match) return 3600;
  const value = parseInt(match[1], 10);
  const unit = match[2];
  if (unit === 's') return value;
  if (unit === 'm') return value * 60;
  if (unit === 'h') return value * 3600;
  return value * 86400;
}

export function signJwt(payload: JwtUserPayload, options?: { expiresIn?: string | number }): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const exp = now + parseExpiresInSeconds(options?.expiresIn ?? config.jwtExpiresIn);
  const body = base64UrlEncode(JSON.stringify({ ...payload, iat: now, exp }));
  const data = `${header}.${body}`;
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', config.jwtSecret).update(data).digest()
  );
  return `${data}.${signature}`;
}

export function verifyJwt(token: string): JwtUserPayload {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new UnauthorizedError('Invalid access token format');
  }
  const [header, body, sig] = parts;
  const expected = base64UrlEncode(
    crypto.createHmac('sha256', config.jwtSecret).update(`${header}.${body}`).digest()
  );
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new UnauthorizedError('Invalid access token signature');
  }
  const decoded = JSON.parse(base64UrlDecode(body).toString('utf8')) as JwtUserPayload & { exp?: number };
  if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) {
    throw new UnauthorizedError('Access token has expired');
  }
  return {
    userId: decoded.userId,
    email: decoded.email,
    firstName: decoded.firstName,
    lastName: decoded.lastName,
    isSuperAdmin: decoded.isSuperAdmin,
  };
}

// Drop-in replacement for Fastify's jwt.sign() expected by authService
export const jwtSigner = {
  sign: signJwt,
};

export function requireAuth(request: Request): JwtUserPayload {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new UnauthorizedError('Missing or invalid Authorization header. Expected Bearer token.');
  }
  const token = authHeader.substring(7).trim();
  return verifyJwt(token);
}

export async function requireTenant(
  request: Request,
  user: JwtUserPayload,
  explicitBusinessId?: string
): Promise<TenantContext> {
  const url = new URL(request.url);
  const businessId =
    request.headers.get('x-business-id') ||
    explicitBusinessId ||
    url.searchParams.get('businessId') ||
    undefined;

  if (!businessId) {
    const defaultMembership = await prisma.member.findFirst({
      where: { userId: user.userId, isActive: true },
      include: { business: true },
      orderBy: { createdAt: 'asc' },
    });

    if (!defaultMembership) {
      throw new BadRequestError('No business selected and user belongs to no active businesses.');
    }

    return {
      businessId: defaultMembership.businessId,
      businessName: defaultMembership.business.name,
      memberId: defaultMembership.id,
      role: defaultMembership.role as Role,
      permissions:
        defaultMembership.permissions.length > 0
          ? defaultMembership.permissions
          : ROLE_PERMISSIONS[defaultMembership.role as Role] || [],
    };
  }

  const membership = await prisma.member.findUnique({
    where: {
      userId_businessId: {
        userId: user.userId,
        businessId,
      },
    },
    include: { business: true },
  });

  if (!membership || !membership.isActive) {
    if (user.isSuperAdmin) {
      const biz = await prisma.business.findUnique({ where: { id: businessId } });
      if (biz) {
        return {
          businessId: biz.id,
          businessName: biz.name,
          memberId: 'super-admin-virtual-member',
          role: 'OWNER',
          permissions: ['*'],
        };
      }
    }
    throw new ForbiddenError('You do not have access to this business or your membership is inactive');
  }

  return {
    businessId: membership.businessId,
    businessName: membership.business.name,
    memberId: membership.id,
    role: membership.role as Role,
    permissions:
      membership.permissions.length > 0
        ? membership.permissions
        : ROLE_PERMISSIONS[membership.role as Role] || [],
  };
}

export function requireRole(tenant: TenantContext, allowedRoles: Role[]): void {
  if (!allowedRoles.includes(tenant.role)) {
    throw new ForbiddenError(`Access denied. Required roles: ${allowedRoles.join(', ')}`);
  }
}

export function requirePermission(tenant: TenantContext, permission: string): void {
  const hasPermission =
    tenant.permissions.includes('*') || tenant.permissions.includes(permission);
  if (!hasPermission) {
    throw new ForbiddenError(`Access denied. Missing required permission: ${permission}`);
  }
}
