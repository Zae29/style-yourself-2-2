import "dotenv/config";

const bool = (v, d = false) => (v === undefined || v === "" ? d : ["1", "true", "yes"].includes(String(v).toLowerCase()));

// Render sets RENDER_EXTERNAL_URL to the service's public address.
const selfUrl = (process.env.RENDER_EXTERNAL_URL || "").replace(/\/$/, "");

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  isTest: process.env.NODE_ENV === "test",
  port: Number(process.env.PORT) || 8080,
  mongoUri: process.env.MONGO_URI || "",
  jwtSecret: process.env.JWT_SECRET || "",
  corsOrigins: [process.env.CORS_ORIGIN || "http://localhost:5173", selfUrl]
    .join(",")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean),
  clientUrl: (process.env.CLIENT_URL || selfUrl || "http://localhost:5173").replace(/\/$/, ""),
  adminEmail: process.env.ADMIN_EMAIL || "",
  adminPassword: process.env.ADMIN_PASSWORD || "",
  replicateToken: process.env.REPLICATE_API_TOKEN || "",
  replicateModel: process.env.REPLICATE_MODEL || "black-forest-labs/flux-kontext-pro",
  stabilityKey: process.env.STABILITY_API_KEY || "",
  aiDemoMode: bool(process.env.AI_DEMO_MODE),
  aiTimeoutMs: Number(process.env.AI_JOB_TIMEOUT_MS) || 120000,
  redisUrl: process.env.REDIS_URL || "",
  runWorker: bool(process.env.RUN_WORKER, true),
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "",
  currency: (process.env.CURRENCY || "usd").toLowerCase(),
};

export function assertEnv() {
  const missing = [];
  if (!env.mongoUri) missing.push("MONGO_URI");
  if (!env.jwtSecret) missing.push("JWT_SECRET");
  if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  if (env.isProd && env.jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters in production");
  }
  if (env.isProd && env.aiDemoMode) {
    console.warn("[warn] AI_DEMO_MODE is on in production. Previews will return the original photo.");
  }
}
