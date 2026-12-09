import { assertEnv, env } from "./config/env.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { createApp } from "./app.js";
import { initQueue, closeQueue } from "./services/jobs.js";
import { aiStatus } from "./services/ai/index.js";
import { ensureAdmin } from "./services/bootstrap.js";

assertEnv();
await connectDB();
console.log("[db] MongoDB connected");
await ensureAdmin();
initQueue();

const ai = aiStatus();
console.log(
  `[ai] replicate=${ai.replicate ? "on" : "off"} stability=${ai.stability ? "on" : "off"}${ai.demo ? " (demo mode)" : ""}`
);

const server = createApp().listen(env.port, () => console.log(`[api] listening on port ${env.port}`));

async function shutdown(signal) {
  console.log(`[api] ${signal} received, shutting down`);
  server.close();
  await closeQueue();
  await disconnectDB();
  process.exit(0);
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
