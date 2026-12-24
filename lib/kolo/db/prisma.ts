import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

if (typeof BigInt !== 'undefined') {
  (BigInt.prototype as any).toJSON = function () {
    return Number(this);
  };
}

type RecordMap = Record<string, any>;

const COMPOUND_KEY_FIELDS = new Set([
  'userId_businessId',
  'businessId_sku',
  'businessId_name',
  'businessId_reference',
  'businessId_saleNumber',
  'businessId_orderNumber',
]);

function matchesValue(actual: any, condition: any): boolean {
  if (condition === undefined) return true;
  if (condition === null) return actual === null || actual === undefined;

  if (condition instanceof Date) {
    return actual instanceof Date
      ? actual.getTime() === condition.getTime()
      : new Date(actual).getTime() === condition.getTime();
  }

  if (typeof condition === 'object' && typeof condition !== 'bigint') {
    if ('equals' in condition) return matchesValue(actual, condition.equals);
    if ('in' in condition && Array.isArray(condition.in)) return condition.in.includes(actual);
    if ('notIn' in condition && Array.isArray(condition.notIn)) return !condition.notIn.includes(actual);
    if ('not' in condition) return !matchesValue(actual, condition.not);
    if ('contains' in condition) {
      if (actual == null) return false;
      const insensitive = condition.mode === 'insensitive';
      const hay = insensitive ? String(actual).toLowerCase() : String(actual);
      const needle = insensitive ? String(condition.contains).toLowerCase() : String(condition.contains);
      return hay.includes(needle);
    }
    if ('gt' in condition) {
      if (actual == null) return false;
      return actual > condition.gt;
    }
    if ('gte' in condition) {
      if (actual == null) return false;
      return actual >= condition.gte;
    }
    if ('lt' in condition) {
      if (actual == null) return false;
      return actual < condition.lt;
    }
    if ('lte' in condition) {
      if (actual == null) return false;
      return actual <= condition.lte;
    }
  }

  if (typeof actual === 'bigint' || typeof condition === 'bigint') {
    try {
      return BigInt(actual) === BigInt(condition);
    } catch {
      return false;
    }
  }

  return actual === condition;
}

function matchesWhere(record: RecordMap, where?: RecordMap): boolean {
  if (!where) return true;

  for (const [key, val] of Object.entries(where)) {
    if (val === undefined) continue;
    if (key === 'OR' && Array.isArray(val)) {
      if (!val.some((sub) => matchesWhere(record, sub))) return false;
      continue;
    }
    if (key === 'AND' && Array.isArray(val)) {
      if (!val.every((sub) => matchesWhere(record, sub))) return false;
      continue;
    }
    if (key === 'NOT') {
      const subs = Array.isArray(val) ? val : [val];
      if (subs.some((sub) => matchesWhere(record, sub))) return false;
      continue;
    }
    if (COMPOUND_KEY_FIELDS.has(key) && val && typeof val === 'object') {
      if (!matchesWhere(record, val)) return false;
      continue;
    }
    if (!matchesValue(record[key], val)) return false;
  }

  return true;
}

function applyOrderBy(rows: RecordMap[], orderBy?: any): RecordMap[] {
  if (!orderBy) return rows;
  const clauses = Array.isArray(orderBy) ? orderBy : [orderBy];
  return [...rows].sort((a, b) => {
    for (const clause of clauses) {
      const [field, dir] = Object.entries(clause)[0] || [];
      if (!field) continue;
      const av = a[field];
      const bv = b[field];
      if (av === bv) continue;
      if (av == null) return dir === 'desc' ? 1 : -1;
      if (bv == null) return dir === 'desc' ? -1 : 1;
      const cmp = av < bv ? -1 : 1;
      return dir === 'desc' ? -cmp : cmp;
    }
    return 0;
  });
}

function applyFieldUpdate(current: any, next: any): any {
  if (next && typeof next === 'object' && !(next instanceof Date) && !Array.isArray(next)) {
    if ('increment' in next) {
      return typeof current === 'bigint' || typeof next.increment === 'bigint'
        ? BigInt(current ?? 0) + BigInt(next.increment)
        : Number(current ?? 0) + Number(next.increment);
    }
    if ('decrement' in next) {
      return typeof current === 'bigint' || typeof next.decrement === 'bigint'
        ? BigInt(current ?? 0) - BigInt(next.decrement)
        : Number(current ?? 0) - Number(next.decrement);
    }
    if ('set' in next) return next.set;
  }
  return next;
}

function createInMemoryPrisma(): PrismaClient {
  console.warn('[AI Studio] DATABASE_URL not set — using in-memory Prisma mock (data resets on restart)');

  const tables = new Map<string, RecordMap[]>();
  const getTable = (name: string): RecordMap[] => {
    if (!tables.has(name)) tables.set(name, []);
    return tables.get(name)!;
  };

  const applyDefaults = (model: string, raw: RecordMap): RecordMap => {
    const now = new Date();
    const record: RecordMap = {
      id: raw.id || crypto.randomUUID(),
      createdAt: raw.createdAt || now,
      updatedAt: raw.updatedAt || now,
      ...raw,
    };

    if (model === 'user') {
      record.isSuperAdmin = record.isSuperAdmin ?? false;
      record.phone = record.phone ?? null;
    } else if (model === 'business') {
      record.country = record.country ?? 'NG';
      record.currency = record.currency ?? 'NGN';
    } else if (model === 'businessSetting') {
      record.allowNegativeStock = record.allowNegativeStock ?? false;
      record.vatRateBps = record.vatRateBps ?? 750;
      record.currencySymbol = record.currencySymbol ?? '₦';
      record.invoicePrefix = record.invoicePrefix ?? 'KOLO-';
      record.lowStockThresholdDefault = record.lowStockThresholdDefault ?? 10;
      record.receiptNotes =
        record.receiptNotes ?? 'Thank you for your patronage! Goods sold in good condition are not returnable.';
      record.bankName = record.bankName ?? 'Moniepoint Microfinance Bank';
      record.bankAccountNumber = record.bankAccountNumber ?? '8239019201';
      record.bankAccountName = record.bankAccountName ?? 'Kolo Demo Business';
      record.bankTransferInstructions =
        record.bankTransferInstructions ??
        'Transfer to this account and upload your payment receipt or enter session ID. Any admin will verify and clear your order.';
    } else if (model === 'member') {
      record.role = record.role ?? 'CASHIER';
      record.permissions = record.permissions ?? [];
      record.isActive = record.isActive ?? true;
    } else if (model === 'product') {
      record.unit = record.unit ?? 'PCS';
      record.costPrice = record.costPrice !== undefined ? BigInt(record.costPrice) : BigInt(0);
      record.sellingPrice = record.sellingPrice !== undefined ? BigInt(record.sellingPrice) : BigInt(0);
      record.currentStock = record.currentStock ?? 0;
      record.minStockAlert = record.minStockAlert ?? 10;
      record.isActive = record.isActive ?? true;
    } else if (model === 'customer') {
      record.totalPurchases = record.totalPurchases !== undefined ? BigInt(record.totalPurchases) : BigInt(0);
      record.currentBalance = record.currentBalance !== undefined ? BigInt(record.currentBalance) : BigInt(0);
    } else if (model === 'sale') {
      record.subtotal = BigInt(record.subtotal ?? 0);
      record.discountAmount = BigInt(record.discountAmount ?? 0);
      record.taxAmount = BigInt(record.taxAmount ?? 0);
      record.grandTotal = BigInt(record.grandTotal ?? 0);
      record.amountPaid = BigInt(record.amountPaid ?? 0);
      record.balanceDue = BigInt(record.balanceDue ?? 0);
      record.paymentStatus = record.paymentStatus ?? 'SUCCESS';
      record.status = record.status ?? 'COMPLETED';
    } else if (model === 'order') {
      record.status = record.status ?? 'DRAFT';
      record.subtotal = BigInt(record.subtotal ?? 0);
      record.discountAmount = BigInt(record.discountAmount ?? 0);
      record.taxAmount = BigInt(record.taxAmount ?? 0);
      record.total = BigInt(record.total ?? 0);
    } else if (model === 'payment') {
      record.amount = BigInt(record.amount ?? 0);
      record.status = record.status ?? 'SUCCESS';
    } else if (model === 'expense') {
      record.amount = BigInt(record.amount ?? 0);
      record.date = record.date || now;
    }

    return record;
  };

  const resolveRelations = (model: string, row: RecordMap, include?: RecordMap, select?: RecordMap): RecordMap => {
    const out: RecordMap = { ...row };
    const spec = select || include;
    if (!spec) return out;

    const populate = (rel: string, subSpec: any) => {
      if (!subSpec) return;
      const subInclude = typeof subSpec === 'object' ? subSpec.include : undefined;
      const subSelect = typeof subSpec === 'object' ? subSpec.select : undefined;
      const subWhere = typeof subSpec === 'object' ? subSpec.where : undefined;

      if (model === 'user' && rel === 'memberships') {
        out.memberships = getTable('member')
          .filter((m) => m.userId === row.id && matchesWhere(m, subWhere))
          .map((m) => resolveRelations('member', m, subInclude, subSelect));
      } else if (model === 'member' && rel === 'business') {
        const biz = getTable('business').find((b) => b.id === row.businessId) || null;
        out.business = biz ? resolveRelations('business', biz, subInclude, subSelect) : null;
      } else if (model === 'member' && rel === 'user') {
        const u = getTable('user').find((x) => x.id === row.userId) || null;
        out.user = u ? resolveRelations('user', u, subInclude, subSelect) : null;
      } else if (model === 'business' && rel === 'settings') {
        out.settings = getTable('businessSetting').find((s) => s.businessId === row.id) || null;
      } else if (model === 'businessSetting' && rel === 'business') {
        const b = getTable('business').find((x) => x.id === row.businessId) || null;
        out.business = b ? resolveRelations('business', b, subInclude, subSelect) : null;
      } else if (model === 'business' && rel === 'members') {
        out.members = getTable('member')
          .filter((m) => m.businessId === row.id && matchesWhere(m, subWhere))
          .map((m) => resolveRelations('member', m, subInclude, subSelect));
      } else if (model === 'refreshToken' && rel === 'user') {
        const u = getTable('user').find((x) => x.id === row.userId) || null;
        out.user = u ? resolveRelations('user', u, subInclude, subSelect) : null;
      } else if (model === 'product' && rel === 'category') {
        const c = row.categoryId ? getTable('category').find((x) => x.id === row.categoryId) || null : null;
        out.category = c ? resolveRelations('category', c, subInclude, subSelect) : null;
      } else if (model === 'product' && rel === 'inventoryMovements') {
        out.inventoryMovements = getTable('inventoryMovement')
          .filter((mv) => mv.productId === row.id)
          .slice(0, subSpec?.take || 50);
      } else if (model === 'inventoryMovement' && rel === 'product') {
        const p = getTable('product').find((x) => x.id === row.productId) || null;
        out.product = p ? resolveRelations('product', p, subInclude, subSelect) : null;
      } else if (model === 'sale' && rel === 'items') {
        out.items = getTable('saleItem')
          .filter((i) => i.saleId === row.id)
          .map((i) => resolveRelations('saleItem', i, subInclude, subSelect));
      } else if (model === 'sale' && rel === 'payments') {
        out.payments = getTable('payment').filter((p) => p.saleId === row.id);
      } else if (model === 'sale' && rel === 'customer') {
        const c = row.customerId ? getTable('customer').find((x) => x.id === row.customerId) || null : null;
        out.customer = c ? resolveRelations('customer', c, subInclude, subSelect) : null;
      } else if (model === 'sale' && rel === 'cashier') {
        const m = row.cashierId ? getTable('member').find((x) => x.id === row.cashierId) || null : null;
        out.cashier = m ? resolveRelations('member', m, subInclude, subSelect) : null;
      } else if (model === 'sale' && rel === 'business') {
        const b = getTable('business').find((x) => x.id === row.businessId) || null;
        out.business = b ? resolveRelations('business', b, subInclude, subSelect) : null;
      } else if (model === 'saleItem' && rel === 'sale') {
        const s = getTable('sale').find((x) => x.id === row.saleId) || null;
        out.sale = s ? resolveRelations('sale', s, subInclude, subSelect) : null;
      } else if (model === 'saleItem' && rel === 'product') {
        const p = getTable('product').find((x) => x.id === row.productId) || null;
        out.product = p ? resolveRelations('product', p, subInclude, subSelect) : null;
      } else if (model === 'order' && rel === 'items') {
        out.items = getTable('orderItem')
          .filter((i) => i.orderId === row.id)
          .map((i) => resolveRelations('orderItem', i, subInclude, subSelect));
      } else if (model === 'order' && rel === 'customer') {
        out.customer = row.customerId
          ? getTable('customer').find((c) => c.id === row.customerId) || null
          : null;
      } else if (model === 'order' && rel === 'payments') {
        out.payments = getTable('payment').filter((p) => p.orderId === row.id);
      } else if (model === 'orderItem' && rel === 'product') {
        const p = getTable('product').find((x) => x.id === row.productId) || null;
        out.product = p ? resolveRelations('product', p, subInclude, subSelect) : null;
      } else if (model === 'payment' && rel === 'sale') {
        const s = row.saleId ? getTable('sale').find((x) => x.id === row.saleId) || null : null;
        out.sale = s ? resolveRelations('sale', s, subInclude, subSelect) : null;
      } else if (model === 'payment' && rel === 'order') {
        const o = row.orderId ? getTable('order').find((x) => x.id === row.orderId) || null : null;
        out.order = o ? resolveRelations('order', o, subInclude, subSelect) : null;
      } else if (model === 'customer' && rel === 'sales') {
        out.sales = getTable('sale').filter((s) => s.customerId === row.id);
      } else if (model === 'auditLog' && rel === 'user') {
        const u = row.userId ? getTable('user').find((x) => x.id === row.userId) || null : null;
        out.user = u ? resolveRelations('user', u, subInclude, subSelect) : null;
      } else if (model === 'category' && rel === '_count') {
        out._count = {
          products: getTable('product').filter((p) => p.categoryId === row.id).length,
        };
      }
    };

    if (include) {
      for (const [k, v] of Object.entries(include)) populate(k, v);
    }
    if (select) {
      const picked: RecordMap = {};
      for (const [k, v] of Object.entries(select)) {
        if (!v) continue;
        if (k in out) {
          picked[k] = out[k];
        } else {
          populate(k, v);
          picked[k] = out[k];
        }
      }
      return picked;
    }

    return out;
  };

  const makeModelDelegate = (model: string) => {
    const insertRecord = (rawData: RecordMap): RecordMap => {
      const data: RecordMap = {};
      const nestedCreates: Array<{ key: string; payload: any }> = [];

      for (const [k, v] of Object.entries(rawData || {})) {
        if (v && typeof v === 'object' && !(v instanceof Date) && !Array.isArray(v) && 'create' in v) {
          nestedCreates.push({ key: k, payload: v.create });
        } else {
          data[k] = v;
        }
      }

      const record = applyDefaults(model, data);
      getTable(model).push(record);

      for (const nc of nestedCreates) {
        const items = Array.isArray(nc.payload) ? nc.payload : [nc.payload];
        const childModel =
          model === 'sale' && nc.key === 'items'
            ? 'saleItem'
            : model === 'order' && nc.key === 'items'
              ? 'orderItem'
              : nc.key;
        const fkField = `${model}Id`;
        for (const item of items) {
          const child = applyDefaults(childModel, { ...item, [fkField]: record.id });
          getTable(childModel).push(child);
        }
      }

      return record;
    };

    return {
      findMany: async (args: any = {}) => {
        let rows = getTable(model).filter((r) => matchesWhere(r, args.where));
        rows = applyOrderBy(rows, args.orderBy);
        if (args.skip) rows = rows.slice(args.skip);
        if (args.take !== undefined) rows = rows.slice(0, args.take);
        return rows.map((r) => resolveRelations(model, r, args.include, args.select));
      },
      findFirst: async (args: any = {}) => {
        let rows = getTable(model).filter((r) => matchesWhere(r, args.where));
        rows = applyOrderBy(rows, args.orderBy);
        return rows[0] ? resolveRelations(model, rows[0], args.include, args.select) : null;
      },
      findUnique: async (args: any = {}) => {
        const row = getTable(model).find((r) => matchesWhere(r, args.where));
        return row ? resolveRelations(model, row, args.include, args.select) : null;
      },
      count: async (args: any = {}) => {
        return getTable(model).filter((r) => matchesWhere(r, args.where)).length;
      },
      create: async (args: any = {}) => {
        const record = insertRecord(args.data || {});
        return resolveRelations(model, record, args.include, args.select);
      },
      update: async (args: any = {}) => {
        const table = getTable(model);
        const row = table.find((r) => matchesWhere(r, args.where));
        if (!row) {
          const err: any = new Error(`Record not found in ${model}`);
          err.code = 'P2025';
          throw err;
        }
        for (const [k, v] of Object.entries(args.data || {})) {
          if (v !== undefined) row[k] = applyFieldUpdate(row[k], v);
        }
        row.updatedAt = new Date();
        return resolveRelations(model, row, args.include, args.select);
      },
      updateMany: async (args: any = {}) => {
        let count = 0;
        for (const row of getTable(model)) {
          if (matchesWhere(row, args.where)) {
            for (const [k, v] of Object.entries(args.data || {})) {
              if (v !== undefined) row[k] = applyFieldUpdate(row[k], v);
            }
            row.updatedAt = new Date();
            count++;
          }
        }
        return { count };
      },
      upsert: async (args: any = {}) => {
        const existing = getTable(model).find((r) => matchesWhere(r, args.where));
        if (existing) {
          for (const [k, v] of Object.entries(args.update || {})) {
            if (v !== undefined) existing[k] = applyFieldUpdate(existing[k], v);
          }
          existing.updatedAt = new Date();
          return resolveRelations(model, existing, args.include, args.select);
        }
        const created = insertRecord(args.create || {});
        return resolveRelations(model, created, args.include, args.select);
      },
      delete: async (args: any = {}) => {
        const table = getTable(model);
        const idx = table.findIndex((r) => matchesWhere(r, args.where));
        if (idx === -1) {
          const err: any = new Error(`Record not found in ${model}`);
          err.code = 'P2025';
          throw err;
        }
        const [removed] = table.splice(idx, 1);
        return removed;
      },
      deleteMany: async (args: any = {}) => {
        const table = getTable(model);
        const before = table.length;
        tables.set(
          model,
          table.filter((r) => !matchesWhere(r, args.where))
        );
        return { count: before - getTable(model).length };
      },
    };
  };

  const delegates = new Map<string, ReturnType<typeof makeModelDelegate>>();
  const proxy: any = new Proxy(
    {},
    {
      get(_target, prop: string) {
        if (prop === '$connect' || prop === '$disconnect') return async () => {};
        if (prop === '$transaction') {
          return async (arg: any) => {
            if (typeof arg === 'function') return arg(proxy);
            if (Array.isArray(arg)) return Promise.all(arg);
            return arg;
          };
        }
        if (prop === 'then') return undefined;
        if (!delegates.has(prop)) delegates.set(prop, makeModelDelegate(prop));
        return delegates.get(prop);
      },
    }
  );

  return proxy as PrismaClient;
}

declare global {
  // eslint-disable-next-line no-var
  var globalPrisma: PrismaClient | undefined;
}

function initPrisma(): PrismaClient {
  if (!process.env.DATABASE_URL) {
    return createInMemoryPrisma();
  }
  try {
    return new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  } catch {
    return createInMemoryPrisma();
  }
}

export const prisma = global.globalPrisma || initPrisma();

if (process.env.NODE_ENV !== 'production') {
  global.globalPrisma = prisma;
}

export default prisma;
