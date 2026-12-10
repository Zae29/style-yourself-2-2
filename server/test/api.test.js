// Integration tests. Need a MongoDB to talk to:
//   MONGO_URI_TEST=mongodb://localhost:27017/sy_test npm test
process.env.NODE_ENV = "test";
process.env.MONGO_URI = process.env.MONGO_URI_TEST || "mongodb://localhost:27017/sy_test";
process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-checks-123456";
process.env.AI_DEMO_MODE = "true";
process.env.REPLICATE_API_TOKEN = "";
process.env.STABILITY_API_KEY = "";
process.env.REDIS_URL = "";
process.env.STRIPE_SECRET_KEY = "sk_test_unit_tests_only";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_unit_tests_only";

const { test, before, after } = await import("node:test");
const assert = (await import("node:assert/strict")).default;
const request = (await import("supertest")).default;
const mongoose = (await import("mongoose")).default;
const Stripe = (await import("stripe")).default;
const { connectDB } = await import("../src/config/db.js");
const { createApp } = await import("../src/app.js");
const User = (await import("../src/models/User.js")).default;
const Order = (await import("../src/models/Order.js")).default;
const Product = (await import("../src/models/Product.js")).default;

// 1x1 JPEG
const JPEG =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

let app;
const ctx = {};
const auth = (t) => ({ Authorization: `Bearer ${t}` });
const nextWeekday = () => {
  const d = new Date();
  do d.setUTCDate(d.getUTCDate() + 1);
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6);
  return d.toISOString().slice(0, 10);
};

before(async () => {
  await connectDB();
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  app = createApp();
});
after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test("health check reports the database", async () => {
  const r = await request(app).get("/api/health");
  assert.equal(r.status, 200);
  assert.equal(r.body.database, "connected");
});

test("register validates input and hides the password", async () => {
  const bad = await request(app).post("/api/auth/register").send({ name: "", email: "x", password: "1" });
  assert.equal(bad.status, 400);
  const r = await request(app)
    .post("/api/auth/register")
    .send({ name: "Jo Client", email: "JO@example.com", password: "password123", hairTexture: "Curly", faceShape: "Oval" });
  assert.equal(r.status, 201);
  assert.ok(r.body.token);
  assert.equal(r.body.user.email, "jo@example.com");
  assert.equal(r.body.user.password, undefined);
  ctx.user = r.body;
  const dup = await request(app).post("/api/auth/register").send({ name: "J", email: "jo@example.com", password: "password123" });
  assert.equal(dup.status, 409);
});

test("login rejects wrong password and accepts the right one", async () => {
  const bad = await request(app).post("/api/auth/login").send({ email: "jo@example.com", password: "nope-nope" });
  assert.equal(bad.status, 401);
  const ok = await request(app).post("/api/auth/login").send({ email: "jo@example.com", password: "password123" });
  assert.equal(ok.status, 200);
  ctx.token = ok.body.token;
});

test("admin-only routes are protected", async () => {
  const r = await request(app).post("/api/hairstyles").set(auth(ctx.token)).send({ name: "X", category: "Men" });
  assert.equal(r.status, 403);
  const anon = await request(app).post("/api/hairstyles").send({ name: "X", category: "Men" });
  assert.equal(anon.status, 401);
});

test("admin creates stylist, hairstyle, product and uploads an image", async () => {
  const reg = await request(app).post("/api/auth/register").send({ name: "Boss", email: "boss@example.com", password: "password123" });
  await User.updateOne({ email: "boss@example.com" }, { role: "admin" });
  ctx.admin = reg.body.token;

  const img = await request(app).post("/api/images").set(auth(ctx.admin)).send({ image: JPEG });
  assert.equal(img.status, 201);
  const served = await request(app).get(img.body.url);
  assert.equal(served.status, 200);
  assert.equal(served.headers["content-type"], "image/jpeg");

  const s = await request(app).post("/api/stylists").set(auth(ctx.admin)).send({ name: "Andre", workingDays: [1, 2, 3, 4, 5] });
  assert.equal(s.status, 201);
  ctx.stylist = s.body;

  const h = await request(app)
    .post("/api/hairstyles")
    .set(auth(ctx.admin))
    .send({ name: "Twist Out", category: "Women", suitableTextures: ["Curly", "Coily"], faceShapes: ["Oval"], stylists: [s.body.id], imageKey: img.body.key, priceCents: 6000 });
  assert.equal(h.status, 201);
  assert.equal(h.body.image, img.body.url);
  ctx.style = h.body;

  await request(app).post("/api/hairstyles").set(auth(ctx.admin)).send({ name: "Buzz Cut", category: "Men", suitableTextures: ["Straight"] });

  const p = await request(app).post("/api/products").set(auth(ctx.admin)).send({ name: "Curl Cream", priceCents: 1999, stock: 3 });
  assert.equal(p.status, 201);
  ctx.product = p.body;
});

test("partial admin updates do not reset other fields", async () => {
  const r = await request(app).put(`/api/hairstyles/${ctx.style.id}`).set(auth(ctx.admin)).send({ priceCents: 6500 });
  assert.equal(r.status, 200);
  assert.equal(r.body.priceCents, 6500);
  assert.deepEqual(r.body.suitableTextures, ["Curly", "Coily"]);
  assert.equal(r.body.category, "Women");
});

test("catalog filters by texture and returns stylists on detail", async () => {
  const list = await request(app).get("/api/hairstyles?texture=Coily");
  assert.equal(list.body.length, 1);
  const one = await request(app).get(`/api/hairstyles/${ctx.style.id}`);
  assert.equal(one.body.stylists[0].name, "Andre");
  const bad = await request(app).get("/api/hairstyles/not-an-id");
  assert.equal(bad.status, 400);
});

test("recommendations rank texture and face shape matches first", async () => {
  const r = await request(app).get("/api/recommendations").set(auth(ctx.token));
  assert.equal(r.status, 200);
  assert.equal(r.body.recommendations[0].name, "Twist Out");
  assert.ok(r.body.recommendations[0].reasons.length >= 2);
});

test("reviews upsert and update the average rating", async () => {
  await request(app).post("/api/reviews").set(auth(ctx.token)).send({ hairstyle: ctx.style.id, rating: 3, comment: "ok" });
  const r = await request(app).post("/api/reviews").set(auth(ctx.token)).send({ hairstyle: ctx.style.id, rating: 5, comment: "great" });
  assert.equal(r.status, 201);
  await request(app).post("/api/reviews").set(auth(ctx.admin)).send({ hairstyle: ctx.style.id, rating: 4 });
  const h = await request(app).get(`/api/hairstyles/${ctx.style.id}`);
  assert.equal(h.body.ratingCount, 2);
  assert.equal(h.body.ratingAvg, 4.5);
  const list = await request(app).get(`/api/reviews?hairstyle=${ctx.style.id}`);
  assert.equal(list.body.length, 2);
});

test("booking prevents double-booking and frees the slot on cancel", async () => {
  const date = nextWeekday();
  const slots = await request(app).get(`/api/stylists/${ctx.stylist.id}/availability?date=${date}`);
  assert.ok(slots.body.slots.length > 0);
  const time = slots.body.slots[0].time;

  const a = await request(app).post("/api/appointments").set(auth(ctx.token)).send({ stylist: ctx.stylist.id, hairstyle: ctx.style.id, date, time });
  assert.equal(a.status, 201);
  const clash = await request(app).post("/api/appointments").set(auth(ctx.admin)).send({ stylist: ctx.stylist.id, date, time });
  assert.equal(clash.status, 409);
  const outside = await request(app).post("/api/appointments").set(auth(ctx.token)).send({ stylist: ctx.stylist.id, date, time: "23:00" });
  assert.equal(outside.status, 400);

  const after = await request(app).get(`/api/stylists/${ctx.stylist.id}/availability?date=${date}`);
  assert.equal(after.body.slots.find((s) => s.time === time).available, false);

  const other = await request(app).patch(`/api/appointments/${a.body.id}/cancel`).set(auth(ctx.admin));
  assert.equal(other.status, 200); // admins may cancel
  const rebook = await request(app).post("/api/appointments").set(auth(ctx.admin)).send({ stylist: ctx.stylist.id, date, time });
  assert.equal(rebook.status, 201);
});

test("AI preview job runs (demo mode), is cached, and can be shared to the gallery", async () => {
  const create = await request(app).post("/api/ai/jobs").set(auth(ctx.token)).send({ hairstyleId: ctx.style.id, image: JPEG });
  assert.equal(create.status, 202);
  let job;
  for (let i = 0; i < 40; i++) {
    job = (await request(app).get(`/api/ai/jobs/${create.body.id}`).set(auth(ctx.token))).body;
    if (job.status === "done" || job.status === "failed") break;
    await new Promise((r) => setTimeout(r, 100));
  }
  assert.equal(job.status, "done", job.error);
  assert.equal(job.provider, "demo");
  assert.equal(job.hairTexture, "Curly");

  const again = await request(app).post("/api/ai/jobs").set(auth(ctx.token)).send({ hairstyleId: ctx.style.id, image: JPEG });
  assert.equal(again.body.cached, true);
  assert.equal(again.body.id, job.id);

  const angles = await request(app).post("/api/ai/jobs").set(auth(ctx.token)).send({ type: "angles", hairstyleId: ctx.style.id, image: JPEG });
  let aj;
  for (let i = 0; i < 40; i++) {
    aj = (await request(app).get(`/api/ai/jobs/${angles.body.id}`).set(auth(ctx.token))).body;
    if (aj.status === "done" || aj.status === "failed") break;
    await new Promise((r) => setTimeout(r, 100));
  }
  assert.equal(aj.status, "done", aj.error);
  assert.deepEqual(aj.results.map((r) => r.label), ["Front", "Left side", "Back", "Right side"]);

  const otherUser = await request(app).get(`/api/ai/jobs/${job.id}`).set(auth(ctx.admin));
  assert.equal(otherUser.status, 403);

  const share = await request(app).post("/api/gallery").set(auth(ctx.token)).send({ jobId: job.id, caption: "Love it" });
  assert.equal(share.status, 400); // demo previews are not shareable
});

test("glasses, shades and outfits: options list, validation, look jobs and 360 of a look", async () => {
  const opts = await request(app).get("/api/ai/looks");
  assert.equal(opts.status, 200);
  assert.ok(opts.body.eyewear.some((e) => e.group === "Shades"));
  assert.ok(opts.body.eyewear.some((e) => e.group === "Glasses"));
  assert.ok(opts.body.outfits.length > 5);

  const none = await request(app).post("/api/ai/jobs").set(auth(ctx.token)).send({ type: "look", hairstyleId: ctx.style.id, image: JPEG });
  assert.equal(none.status, 400);
  const unknown = await request(app).post("/api/ai/jobs").set(auth(ctx.token)).send({ type: "look", hairstyleId: ctx.style.id, image: JPEG, eyewear: "monocle" });
  assert.equal(unknown.status, 400);

  const wait = async (id) => {
    let j;
    for (let i = 0; i < 40; i++) {
      j = (await request(app).get(`/api/ai/jobs/${id}`).set(auth(ctx.token))).body;
      if (j.status === "done" || j.status === "failed") return j;
      await new Promise((r) => setTimeout(r, 100));
    }
    return j;
  };

  const look = await request(app)
    .post("/api/ai/jobs")
    .set(auth(ctx.token))
    .send({ type: "look", hairstyleId: ctx.style.id, image: JPEG, eyewear: "aviator-shades", outfit: "denim-jacket" });
  assert.equal(look.status, 202);
  const done = await wait(look.body.id);
  assert.equal(done.status, "done", done.error);
  assert.equal(done.eyewear, "aviator-shades");
  assert.equal(done.lookLabel, "Aviators + Denim jacket");

  const again = await request(app)
    .post("/api/ai/jobs")
    .set(auth(ctx.token))
    .send({ type: "look", hairstyleId: ctx.style.id, image: JPEG, eyewear: "aviator-shades", outfit: "denim-jacket" });
  assert.equal(again.body.cached, true);

  const other = await request(app)
    .post("/api/ai/jobs")
    .set(auth(ctx.token))
    .send({ type: "look", hairstyleId: ctx.style.id, image: JPEG, eyewear: "round-glasses" });
  assert.notEqual(other.body.id, look.body.id); // different choices are a new job

  const spin = await request(app)
    .post("/api/ai/jobs")
    .set(auth(ctx.token))
    .send({ type: "angles", hairstyleId: ctx.style.id, image: JPEG, eyewear: "aviator-shades", outfit: "denim-jacket" });
  const spun = await wait(spin.body.id);
  assert.equal(spun.status, "done", spun.error);
  assert.equal(spun.results.length, 4);
  assert.equal(spun.lookLabel, "Aviators + Denim jacket");

  // A plain preview ignores accessory fields
  const plain = await request(app)
    .post("/api/ai/jobs")
    .set(auth(ctx.token))
    .send({ hairstyleId: ctx.style.id, image: JPEG, eyewear: "aviator-shades" });
  assert.equal(plain.body.eyewear, null);
  assert.equal(plain.body.cached, true);
});

test("discover: swipe deck, learning from swipes, likes, and today's everyday look", async () => {
  const mk = (body) => request(app).post("/api/hairstyles").set(auth(ctx.admin)).send(body).then((r) => r.body);
  const coilyLow = await mk({ name: "Coily Low A", category: "Adults", suitableTextures: ["Curly", "Coily"], maintenance: "Low" });
  const coilyLow2 = await mk({ name: "Coily Low B", category: "Adults", suitableTextures: ["Curly", "Coily"], maintenance: "Low" });
  const highUpkeep = await mk({ name: "Sculpted Updo", category: "Adults", suitableTextures: ["Curly"], maintenance: "High" });
  const menCurly = await mk({ name: "Curly Top Fade", category: "Men", suitableTextures: ["Curly"], maintenance: "Medium" });
  assert.equal(coilyLow.maintenance, "Low");

  const login = await request(app).post("/api/auth/register").send({ name: "Sam Swipe", email: "sam@example.com", password: "password123", hairTexture: "Curly" });
  const t = login.body.token;

  const anon = await request(app).get("/api/discover/deck");
  assert.equal(anon.status, 401);

  const deck = await request(app).get("/api/discover/deck").set(auth(t));
  assert.equal(deck.status, 200);
  assert.ok(deck.body.cards.length >= 4);
  assert.ok(deck.body.cards.every((c) => c.match >= 0 && c.match <= 100));

  const bad = await request(app).post("/api/discover/swipe").set(auth(t)).send({ hairstyleId: coilyLow.id, action: "maybe" });
  assert.equal(bad.status, 400);

  // Teach it: likes Adults low-maintenance, passes on Men's styles.
  assert.equal((await request(app).post("/api/discover/swipe").set(auth(t)).send({ hairstyleId: coilyLow.id, action: "like" })).status, 201);
  const saved = await request(app).post("/api/discover/swipe").set(auth(t)).send({ hairstyleId: highUpkeep.id, action: "save" });
  assert.ok(saved.body.user.favorites.includes(highUpkeep.id));
  await request(app).post("/api/discover/swipe").set(auth(t)).send({ hairstyleId: menCurly.id, action: "pass" });

  const after = await request(app).get("/api/discover/deck?limit=30").set(auth(t));
  const ids = after.body.cards.map((c) => c.id);
  assert.ok(!ids.includes(coilyLow.id) && !ids.includes(menCurly.id) && !ids.includes(highUpkeep.id), "swiped cards leave the deck");
  assert.equal(after.body.learnedFrom, 3);

  // The unseen sibling of a liked style now ranks above a passed-on kind of style.
  const recs = await request(app).get("/api/recommendations").set(auth(t));
  const names = recs.body.recommendations.map((r) => r.name);
  assert.ok(names.includes("Coily Low B"));
  assert.ok(!names.includes("Curly Top Fade"), "passed styles are left out");
  const b = recs.body.recommendations.find((r) => r.name === "Coily Low B");
  assert.ok(b.reasons.some((r) => /adult styles|low-maintenance/.test(r)), JSON.stringify(b.reasons));

  const likes = await request(app).get("/api/discover/likes").set(auth(t));
  assert.deepEqual(likes.body.map((l) => l.name).sort(), ["Coily Low A", "Sculpted Updo"]);

  const t1 = await request(app).get("/api/discover/today?date=2026-12-10").set(auth(t));
  const t2 = await request(app).get("/api/discover/today?date=2026-12-10").set(auth(t));
  assert.equal(t1.status, 200);
  assert.equal(t1.body.look.hairstyle.id, t2.body.look.hairstyle.id, "same pick all day");
  assert.notEqual(t1.body.look.hairstyle.maintenance, "High", "today's look is an everyday style");
  assert.ok(t1.body.look.outfit.id);
  assert.ok(t1.body.look.notes.length >= 2);

  const undo = await request(app).delete(`/api/discover/swipe/${menCurly.id}`).set(auth(t));
  assert.equal(undo.status, 200);
  const unsave = await request(app).delete(`/api/discover/swipe/${highUpkeep.id}?unsave=1`).set(auth(t));
  assert.ok(!unsave.body.user.favorites.includes(highUpkeep.id), "undoing a save unsaves it");
  const reset = await request(app).post("/api/discover/reset").set(auth(t));
  assert.equal(reset.body.cleared, 1);
  void coilyLow2;

  // A customer who has tried looks gets their usual eyewear and outfit.
  const mine = await request(app).get("/api/discover/today").set(auth(ctx.token));
  assert.equal(mine.body.look.eyewear?.id, "aviator-shades");
  if (mine.body.look.hairstyle.category !== "Kids") assert.equal(mine.body.look.outfit.id, "denim-jacket");
});

test("bad uploads are rejected", async () => {
  const r = await request(app).post("/api/ai/jobs").set(auth(ctx.token)).send({ hairstyleId: ctx.style.id, image: "data:image/jpeg;base64,aGVsbG8=" });
  assert.equal(r.status, 400);
  const svg = await request(app).post("/api/ai/jobs").set(auth(ctx.token)).send({ hairstyleId: ctx.style.id, image: "data:image/svg+xml;base64,PHN2Zz4=" });
  assert.equal(svg.status, 400);
});

test("Stripe webhook verifies signatures and marks orders paid once", async () => {
  const order = await Order.create({
    user: ctx.user.user.id,
    items: [{ product: ctx.product.id, name: "Curl Cream", unitAmount: 1999, quantity: 2 }],
    amountTotal: 3998,
    stripeSessionId: "cs_test_123",
  });
  const payload = JSON.stringify({
    id: "evt_1",
    object: "event",
    type: "checkout.session.completed",
    data: { object: { id: "cs_test_123", object: "checkout.session", payment_status: "paid" } },
  });
  const stripe = new Stripe("sk_test_unit_tests_only");
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret: "whsec_unit_tests_only" });

  const forged = await request(app).post("/api/stripe/webhook").set("Content-Type", "application/json").set("Stripe-Signature", "t=1,v1=bad").send(payload);
  assert.equal(forged.status, 400);

  for (let i = 0; i < 2; i++) {
    const ok = await request(app).post("/api/stripe/webhook").set("Content-Type", "application/json").set("Stripe-Signature", header).send(payload);
    assert.equal(ok.status, 200);
  }
  const paid = await Order.findById(order._id);
  assert.equal(paid.status, "paid");
  const p = await Product.findById(ctx.product.id);
  assert.equal(p.stock, 1); // reduced once, not twice
});

test("checkout refuses quantities above stock", async () => {
  const r = await request(app).post("/api/checkout").set(auth(ctx.token)).send({ items: [{ productId: ctx.product.id, quantity: 5 }] });
  assert.equal(r.status, 400);
  assert.match(r.body.message, /left in stock/);
});

test("unknown routes return JSON 404", async () => {
  const r = await request(app).get("/api/nope");
  assert.equal(r.status, 404);
  assert.ok(r.body.message);
});
