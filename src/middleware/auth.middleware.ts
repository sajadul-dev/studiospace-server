import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";
import { auth } from "../config/auth.js";
import {
  JWT_COOKIE_NAME,
  verifyJwtToken,
  type AuthUserPayload,
} from "../utils/jwt.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
    }
  }
}

function sendUnauthorized(res: Response, message: string): void {
  res.status(401).json({
    success: false,
    message,
  });
}

/**
 * Protects private routes by validating the `studiospace_token` HTTPOnly JWT cookie,
 * falling back to an active Better Auth session cookie when the JWT cookie is absent.
 */
export async function verifyAuthToken(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = req.cookies?.[JWT_COOKIE_NAME];

  if (typeof token === "string" && token.trim().length > 0) {
    try {
      req.user = verifyJwtToken(token);
      next();
      return;
    } catch {
      sendUnauthorized(res, "Unauthorized: Invalid or expired authentication token.");
      return;
    }
  }

  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session?.user) {
      sendUnauthorized(res, "Unauthorized: Authentication required.");
      return;
    }

    req.user = {
      userId: session.user.id,
      email: session.user.email,
      name: session.user.name,
      image: session.user.image ?? null,
    };

    next();
  } catch {
    sendUnauthorized(res, "Unauthorized: Unable to verify authentication session.");
  }
}
