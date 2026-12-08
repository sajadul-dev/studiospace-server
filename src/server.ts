import "dotenv/config";
import { toNodeHandler } from "better-auth/node";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { auth } from "./config/auth.js";
import { closeDB, connectDB, isDBConnected } from "./config/db.js";
import bookingsRouter from "./routes/bookings.routes.js";
import jwtRouter from "./routes/jwt.routes.js";
import reviewsRouter from "./routes/reviews.routes.js";
import studiosRouter from "./routes/studios.routes.js";
import wishlistRouter from "./routes/wishlist.routes.js";

const app = express();
const port = Number(process.env.PORT?.trim() || 5000);
const clientUrl = process.env.CLIENT_URL?.trim() || "http://localhost:3000";

app.set("trust proxy", 1);

// 1. CORS must run before Better Auth and all API routes so credentials and preflight headers apply everywhere.
app.use(
  cors({
    origin: clientUrl,
    credentials: true,
  })
);

// 2. Mount Better Auth BEFORE express.json() so raw request streams remain intact.
app.all("/api/auth/*splat", toNodeHandler(auth));

// 3. Standard parsers for application routes.
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// 4. Health check endpoint.
app.get("/api/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    service: "studiospace-server",
    status: "healthy",
    database: isDBConnected() ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
  });
});

// 5. Challenge 1 — JWT HTTPOnly cookie issuance, clearing, and verification.
app.use("/api/jwt", jwtRouter);

// 6. Core domain REST APIs.
app.use("/api/studios", studiosRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/reviews", reviewsRouter);
app.use("/api/wishlist", wishlistRouter);

// 6. 404 fallback for unknown endpoints.
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "Endpoint not found.",
  });
});

// 7. Global error handler.
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[server] Unhandled error:", err);
  res.status(500).json({
    success: false,
    message:
      process.env.NODE_ENV === "production"
        ? "Internal server error."
        : err.message,
  });
});

async function startServer(): Promise<void> {
  await connectDB();

  const server = app.listen(port, () => {
    console.log(`[server] StudioSpace API running on http://localhost:${port}`);
    console.log(`[server] CORS allowed origin: ${clientUrl}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`[server] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await closeDB();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });
  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
}

void startServer();

export default app;
