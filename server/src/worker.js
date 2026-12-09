// Optional: run AI jobs in a separate process (e.g. a Render Background Worker).
// Set RUN_WORKER=false on the web service and start this with `node src/worker.js`.
import { assertEnv, env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { startWorker } from "./services/jobs.js";

assertEnv();
if (!env.redisUrl) throw new Error("REDIS_URL is required for a separate worker process");
await connectDB();
startWorker();
console.log("[worker] waiting for AI jobs");
