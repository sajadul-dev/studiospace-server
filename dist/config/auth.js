import "dotenv/config";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { getDB, getMongoClient } from "./db.js";
const clientUrl = process.env.CLIENT_URL?.trim() || "http://localhost:3000";
const port = process.env.PORT?.trim() || "5000";
const baseURL = process.env.BETTER_AUTH_URL?.trim() || `http://localhost:${port}`;
const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || "";
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || "";
if (!process.env.BETTER_AUTH_SECRET?.trim()) {
    console.warn("[auth] BETTER_AUTH_SECRET is not set. Using a development fallback secret; set BETTER_AUTH_SECRET in .env before deploying.");
}
export const auth = betterAuth({
    database: mongodbAdapter(getDB(), {
        client: getMongoClient(),
    }),
    baseURL,
    secret: process.env.BETTER_AUTH_SECRET?.trim() ||
        process.env.JWT_SECRET?.trim() ||
        "studiospace-dev-better-auth-secret-change-in-production",
    trustedOrigins: [clientUrl],
    emailAndPassword: {
        enabled: true,
        requireEmailVerification: false,
    },
    socialProviders: {
        google: {
            clientId: googleClientId || "placeholder-google-client-id",
            clientSecret: googleClientSecret || "placeholder-google-client-secret",
            enabled: Boolean(googleClientId && googleClientSecret),
        },
    },
});
//# sourceMappingURL=auth.js.map