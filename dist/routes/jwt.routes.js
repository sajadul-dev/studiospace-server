import { fromNodeHeaders } from "better-auth/node";
import { Router } from "express";
import { auth } from "../config/auth.js";
import { verifyAuthToken } from "../middleware/auth.middleware.js";
import { getAuthCookieOptions, getClearAuthCookieOptions, JWT_COOKIE_NAME, signAuthToken, } from "../utils/jwt.js";
const jwtRouter = Router();
/**
 * POST /api/jwt/issue
 * Validates the active Better Auth session and sets an HTTPOnly `studiospace_token` JWT cookie.
 */
jwtRouter.post("/issue", async (req, res) => {
    try {
        const session = await auth.api.getSession({
            headers: fromNodeHeaders(req.headers),
        });
        if (!session?.user) {
            res.status(401).json({
                success: false,
                message: "Unauthorized: Active Better Auth session is required to issue a token.",
            });
            return;
        }
        const userPayload = {
            userId: session.user.id,
            email: session.user.email,
            name: session.user.name,
            image: session.user.image ?? null,
        };
        const token = signAuthToken(userPayload);
        res.cookie(JWT_COOKIE_NAME, token, getAuthCookieOptions());
        res.status(200).json({
            success: true,
            message: "Authentication cookie issued.",
            user: userPayload,
        });
    }
    catch (error) {
        console.error("[jwt/issue] Failed to issue JWT cookie:", error);
        res.status(500).json({
            success: false,
            message: "Failed to issue authentication token.",
        });
    }
});
/**
 * POST /api/jwt/clear
 * Clears the HTTPOnly `studiospace_token` cookie on logout.
 */
jwtRouter.post("/clear", (_req, res) => {
    res.clearCookie(JWT_COOKIE_NAME, getClearAuthCookieOptions());
    res.status(200).json({
        success: true,
        message: "Authentication cookie cleared.",
    });
});
/**
 * GET /api/jwt/me
 * Protected verification route confirming the caller's authenticated session/JWT.
 */
jwtRouter.get("/me", verifyAuthToken, (req, res) => {
    res.status(200).json({
        success: true,
        user: req.user,
    });
});
export default jwtRouter;
//# sourceMappingURL=jwt.routes.js.map