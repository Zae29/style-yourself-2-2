import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import { env } from "../config/env.js";
import AiJob from "../models/AiJob.js";
import Hairstyle from "../models/Hairstyle.js";
import { getImage, saveImage } from "./images.js";
import { generatePreview, generateAngles, generateLook } from "./ai/index.js";
import { findEyewear, findOutfit } from "./ai/looks.js";

const QUEUE_NAME = "style-yourself-ai";
let queue = null;
let worker = null;
let connection = null;

// ---------- the actual work ----------

async function loadFront(job, selfie, hairstyle, signal, deadline) {
  // Reuse a finished front preview for the same photo, style and texture when one exists.
  // Only hair-only jobs count: a "look" or a 360° view of a look starts with accessories added.
  const previous = await AiJob.findOne({
    user: job.user,
    selfieHash: job.selfieHash,
    hairstyle: job.hairstyle,
    hairTexture: job.hairTexture,
    eyewear: null,
    outfit: null,
    type: { $in: ["preview", "angles"] },
    status: "done",
    _id: { $ne: job._id },
  }).sort({ createdAt: -1 });
  if (previous?.results?.[0]) {
    const img = await getImage(previous.results[0].key);
    if (img) return { buffer: img.data, mime: img.mime, key: img.key, provider: previous.provider };
  }
  const out = await generatePreview({ selfie, hairstyle, texture: job.hairTexture, signal, deadline });
  const saved = await saveImage({ buffer: out.buffer, mime: out.mime, kind: "result", owner: job.user });
  return { ...out, key: saved.key };
}

const hasLook = (job) => Boolean(job.eyewear || job.outfit);

/** Hairstyle preview with glasses/shades/outfit added. Reuses a finished look for the same choices. */
async function loadLook(job, selfie, hairstyle, signal, deadline) {
  const front = await loadFront(job, selfie, hairstyle, signal, deadline);
  if (!hasLook(job)) return front;
  const previous = await AiJob.findOne({
    user: job.user,
    selfieHash: job.selfieHash,
    hairstyle: job.hairstyle,
    hairTexture: job.hairTexture,
    eyewear: job.eyewear,
    outfit: job.outfit,
    type: { $in: ["look", "angles"] },
    status: "done",
    _id: { $ne: job._id },
  }).sort({ createdAt: -1 });
  if (previous?.results?.[0]) {
    const img = await getImage(previous.results[0].key);
    if (img) return { buffer: img.data, mime: img.mime, key: img.key, provider: previous.provider };
  }
  const out = await generateLook({
    front,
    eyewear: findEyewear(job.eyewear),
    outfit: findOutfit(job.outfit),
    signal,
    deadline,
  });
  if (out.provider === "demo") return { ...front, provider: "demo" };
  const saved = await saveImage({ buffer: out.buffer, mime: out.mime, kind: "result", owner: job.user });
  return { ...out, key: saved.key };
}

export async function processJob(jobId) {
  const job = await AiJob.findById(jobId);
  if (!job || job.status !== "queued") return;
  job.status = "processing";
  job.startedAt = new Date();
  await job.save();

  const started = Date.now();
  const deadline = started + env.aiTimeoutMs - 2000;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), env.aiTimeoutMs);

  try {
    const [selfieImg, hairstyle] = await Promise.all([getImage(job.selfieKey), Hairstyle.findById(job.hairstyle)]);
    if (!selfieImg) throw new Error("The uploaded photo has expired. Please upload it again.");
    if (!hairstyle) throw new Error("That hairstyle no longer exists");
    const selfie = { buffer: selfieImg.data, mime: selfieImg.mime };

    const work = (async () => {
      // For a look, and for a 360° view of a look, the base image already has the accessories.
      const front = await loadLook(job, selfie, hairstyle, ctrl.signal, deadline);
      if (job.type === "preview" || job.type === "look") {
        return { provider: front.provider, results: [{ key: front.key, label: "Front" }] };
      }
      const angles = await generateAngles({ front, signal: ctrl.signal, deadline });
      const saved = await Promise.all(
        angles.map((a) =>
          a.provider === "demo"
            ? { key: front.key, label: a.label }
            : saveImage({ buffer: a.buffer, mime: a.mime, kind: "result", owner: job.user }).then((s) => ({
                key: s.key,
                label: a.label,
              }))
        )
      );
      // Order around the head: front, left, back, right
      return { provider: front.provider, results: [{ key: front.key, label: "Front" }, ...saved] };
    })();

    const timeout = new Promise((_, reject) =>
      ctrl.signal.addEventListener("abort", () => reject(new Error("Processing took longer than the time limit")))
    );
    const { provider, results } = await Promise.race([work, timeout]);
    job.set({ status: "done", provider, results, finishedAt: new Date(), error: null });
  } catch (e) {
    job.set({ status: "failed", error: e.message || "Generation failed", finishedAt: new Date() });
  } finally {
    clearTimeout(timer);
    await job.save();
  }
}

// ---------- in-process runner (no Redis) ----------

const MAX_LOCAL = 3;
let running = 0;
const pending = [];

function runLocal(jobId) {
  pending.push(jobId);
  drain();
}
function drain() {
  while (running < MAX_LOCAL && pending.length) {
    const id = pending.shift();
    running++;
    processJob(id)
      .catch((e) => console.error("[ai] job error", e))
      .finally(() => {
        running--;
        drain();
      });
  }
}

// ---------- public API ----------

export function initQueue() {
  if (!env.redisUrl) {
    console.log("[queue] REDIS_URL not set; AI jobs run inside the web process");
    return;
  }
  connection = new IORedis(env.redisUrl, { maxRetriesPerRequest: null });
  connection.on("error", (e) => console.error("[queue] redis error:", e.message));
  queue = new Queue(QUEUE_NAME, { connection });
  if (env.runWorker) startWorker();
  console.log(`[queue] BullMQ queue ready${env.runWorker ? " with in-process worker" : ""}`);
}

export function startWorker() {
  if (!connection) connection = new IORedis(env.redisUrl, { maxRetriesPerRequest: null });
  worker = new Worker(QUEUE_NAME, async (j) => processJob(j.data.jobId), { connection, concurrency: 4 });
  worker.on("failed", (j, e) => console.error("[queue] job failed", j?.id, e?.message));
  return worker;
}

export async function enqueue(jobId) {
  if (queue) {
    await queue.add("run", { jobId: String(jobId) }, { removeOnComplete: 1000, removeOnFail: 1000 });
  } else {
    runLocal(String(jobId));
  }
}

/** Mark jobs that were left behind by a restart as failed so the client stops waiting. */
export async function expireStaleJob(job) {
  const limit = env.aiTimeoutMs + 60000;
  if (["queued", "processing"].includes(job.status) && Date.now() - job.createdAt.getTime() > limit) {
    job.set({ status: "failed", error: "The job was interrupted. Please try again.", finishedAt: new Date() });
    await job.save();
  }
  return job;
}

export async function closeQueue() {
  await worker?.close();
  await queue?.close();
  await connection?.quit().catch(() => {});
}
