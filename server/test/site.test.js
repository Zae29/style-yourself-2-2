// Checks that the server hosts the built website when client/dist exists.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-checks-123456";

const { test } = await import("node:test");
const assert = (await import("node:assert/strict")).default;
const fs = await import("node:fs");
const os = await import("node:os");
const path = await import("node:path");
const request = (await import("supertest")).default;
const { createApp } = await import("../src/app.js");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sy-site-"));
fs.mkdirSync(path.join(dir, "assets"));
fs.writeFileSync(path.join(dir, "index.html"), "<!doctype html><title>Style Yourself</title><div id=root></div>");
fs.writeFileSync(path.join(dir, "assets", "app-abc123.js"), "console.log(1)");

test("serves the website, page routes and assets from one address", async () => {
  process.env.CLIENT_DIST = dir;
  const app = createApp();

  for (const page of ["/", "/discover", "/styles/123", "/admin"]) {
    const res = await request(app).get(page).expect(200);
    assert.match(res.text, /Style Yourself/, page);
    assert.match(res.headers["content-type"], /html/);
  }

  const js = await request(app).get("/assets/app-abc123.js").expect(200);
  assert.match(js.headers["cache-control"], /immutable/);
  await request(app).get("/assets/missing.js").expect(404);

  // API addresses never fall back to the website.
  const api = await request(app).get("/api/nope").expect(404);
  assert.match(api.headers["content-type"], /json/);
  await request(app).post("/discover").expect(404);
});

test("without a built website the root answers as an API", async () => {
  process.env.CLIENT_DIST = path.join(dir, "does-not-exist");
  const res = await request(createApp()).get("/").expect(200);
  assert.equal(res.body.name, "Style Yourself API");
  delete process.env.CLIENT_DIST;
});
