// import dotenv from 'dotenv';
// dotenv.config();

// export const config = {
//   env: process.env.NODE_ENV || 'development',
//   isProduction: process.env.NODE_ENV === 'production',
//   port: parseInt(process.env.PORT || '3000', 10),
//   host: process.env.HOST || '0.0.0.0',
//   apiPrefix: '/api/v1',

//   // Database & Cache
//   databaseUrl: process.env.DATABASE_URL || 'postgresql://kolo_user:kolo_secure_pass_2026@localhost:5432/kolo_db?schema=public',
//   redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',

//   // Authentication & Security
//   jwtSecret: process.env.JWT_SECRET || 'kolo_super_secure_jwt_access_token_secret_key_2026_xyz',
//   jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
//   jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'kolo_super_secure_jwt_refresh_token_secret_key_2026_abc',
//   jwtRefreshExpiresInDays: parseInt(process.env.JWT_REFRESH_EXPIRES_IN_DAYS || '30', 10),
//   saltRounds: 10,

//   // Payment Gateways (Nigerian SME defaults)
//   paystack: {
//     secretKey: process.env.PAYSTACK_SECRET_KEY || 'sk_test_kolo_dummy_paystack_secret_key',
//     publicKey: process.env.PAYSTACK_PUBLIC_KEY || 'pk_test_kolo_dummy_paystack_public_key',
//   },
//   flutterwave: {
//     secretKey: process.env.FLUTTERWAVE_SECRET_KEY || 'FLWSECK_TEST-kolo_dummy_secret_key',
//     secretHash: process.env.FLUTTERWAVE_SECRET_HASH || 'kolo_flw_webhook_secret_hash_2026',
//   },

//   // Business Defaults
//   defaultCurrency: 'NGN',
//   defaultCurrencySymbol: '₦',
//   defaultVatRateBps: 750, // 7.5% Nigerian VAT
//   rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || '500', 10),
//   rateLimitWindowMs: 60 * 1000,
// } as const;

import dotenv from "dotenv";

dotenv.config();

function requiredEnv(key: string): string {
  const value = process.env[key]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }

  return value;
}

function optionalEnv(key: string): string | undefined {
  return process.env[key]?.trim() || undefined;
}

function numberEnv(key: string, fallback: number): number {
  const value = process.env[key];

  if (!value) return fallback;

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Invalid numeric environment variable: ${key}`);
  }

  return parsed;
}

const nodeEnv = process.env.NODE_ENV || "development";

export const config = {
  env: nodeEnv,
  isProduction: nodeEnv === "production",

  port: numberEnv("PORT", 3000),
  host: process.env.HOST || "0.0.0.0",
  apiPrefix: "/api/v1",

  // Database & Cache
  databaseUrl: requiredEnv("DATABASE_URL"),
  redisUrl: optionalEnv("REDIS_URL"),

  // Authentication & Security
  jwtSecret: requiredEnv("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1h",

  jwtRefreshSecret: requiredEnv("JWT_REFRESH_SECRET"),
  jwtRefreshExpiresInDays: numberEnv("JWT_REFRESH_EXPIRES_IN_DAYS", 30),

  saltRounds: 10,

  // Payment Gateways
  paystack: {
    secretKey: optionalEnv("PAYSTACK_SECRET_KEY"),
    publicKey: optionalEnv("PAYSTACK_PUBLIC_KEY"),
  },

  flutterwave: {
    secretKey: optionalEnv("FLUTTERWAVE_SECRET_KEY"),
    secretHash: optionalEnv("FLUTTERWAVE_SECRET_HASH"),
  },

  // Business Defaults
  defaultCurrency: "NGN",
  defaultCurrencySymbol: "₦",
  defaultVatRateBps: 750,

  rateLimitMax: numberEnv("RATE_LIMIT_MAX", 500),
  rateLimitWindowMs: 60 * 1000,
} as const;
