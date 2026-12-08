import "dotenv/config";
import type { CookieOptions } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";

export const JWT_COOKIE_NAME = "studiospace_token";
export const JWT_EXPIRES_IN = "7d";
export const JWT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export const authUserPayloadSchema = z.object({
  userId: z.string().min(1),
  email: z.string().email(),
  name: z.string(),
  image: z.string().nullable().optional().default(null),
});

export type AuthUserPayload = z.infer<typeof authUserPayloadSchema>;

let warnedMissingSecret = false;

/**
 * Resolves the JWT signing secret. Fails closed in production if `JWT_SECRET` is unset.
 */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret) {
    return secret;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET environment variable must be defined in production.");
  }

  if (!warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn(
      "[jwt] JWT_SECRET is not set. Using a development fallback secret; set JWT_SECRET in .env."
    );
  }

  return "studiospace-dev-jwt-secret-change-in-production";
}

/**
 * Cookie attributes for the HTTPOnly `studiospace_token` cookie.
 * Uses `SameSite=Lax` locally and `SameSite=None; Secure` in production for cross-site deployments.
 */
export function getAuthCookieOptions(): CookieOptions {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
    maxAge: JWT_MAX_AGE_MS,
  };
}

/**
 * Cookie attributes used when clearing `studiospace_token` on logout.
 */
export function getClearAuthCookieOptions(): CookieOptions {
  const { maxAge: _maxAge, ...clearOptions } = getAuthCookieOptions();
  return clearOptions;
}

/**
 * Signs a 7-day JWT containing the authenticated user's identity claims.
 */
export function signAuthToken(payload: AuthUserPayload): string {
  const validated = authUserPayloadSchema.parse(payload);
  return jwt.sign(validated, getJwtSecret(), {
    expiresIn: JWT_EXPIRES_IN,
  });
}

/**
 * Verifies a JWT string and returns the validated user payload.
 */
export function verifyJwtToken(token: string): AuthUserPayload {
  const decoded = jwt.verify(token, getJwtSecret());
  return authUserPayloadSchema.parse(decoded);
}
