const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const path = require("path");
const bcrypt = require("bcryptjs");
const { stubModule } = require("./helpers");

const { isMockPaymentAllowed, verifyRazorpaySignature, isMockOrderId } = require("../utils/paymentSecurity");
const { escapeHtml } = require("../utils/escapeHtml");
const { createRateLimiter } = require("../middleware/rateLimit");
const { buildCorsOptions } = require("../app");

describe("isMockPaymentAllowed", () => {
  test("is off by default", () => {
    assert.equal(isMockPaymentAllowed({}), false);
  });
  test("is off in production even when the flag is set", () => {
    assert.equal(isMockPaymentAllowed({ ALLOW_MOCK_PAYMENTS: "true", NODE_ENV: "production" }), false);
  });
  test("is off when real Razorpay keys exist", () => {
    assert.equal(
      isMockPaymentAllowed({ ALLOW_MOCK_PAYMENTS: "true", NODE_ENV: "development", RAZORPAY_KEY_ID: "k", RAZORPAY_KEY_SECRET: "s" }),
      false
    );
  });
  test("is on only with the explicit flag outside production", () => {
    assert.equal(isMockPaymentAllowed({ ALLOW_MOCK_PAYMENTS: "true", NODE_ENV: "development" }), true);
  });
  test("recognises mock order ids", () => {
    assert.equal(isMockOrderId("mock_order_1_2"), true);
    assert.equal(isMockOrderId("order_abc"), false);
  });
});

describe("verifyRazorpaySignature", () => {
  const secret = "s3cret";
  const good = crypto.createHmac("sha256", secret).update("order_1|pay_1").digest("hex");
  test("accepts the correct signature", () => {
    assert.equal(verifyRazorpaySignature({ orderId: "order_1", paymentId: "pay_1", signature: good, secret }), true);
  });
  test("rejects a wrong, short or missing signature", () => {
    assert.equal(verifyRazorpaySignature({ orderId: "order_1", paymentId: "pay_2", signature: good, secret }), false);
    assert.equal(verifyRazorpaySignature({ orderId: "order_1", paymentId: "pay_1", signature: "ab", secret }), false);
    assert.equal(verifyRazorpaySignature({ orderId: "order_1", paymentId: "pay_1", signature: undefined, secret }), false);
    assert.equal(verifyRazorpaySignature({ orderId: "order_1", paymentId: "pay_1", signature: good, secret: "" }), false);
  });
});

test("escapeHtml neutralises markup", () => {
  assert.equal(escapeHtml(`<img src=x onerror="a">&'`), "&lt;img src=x onerror=&quot;a&quot;&gt;&amp;&#39;");
  assert.equal(escapeHtml(undefined), "");
});

test("rate limiter returns 429 after the limit", () => {
  const limiter = createRateLimiter({ windowMs: 60000, max: 2 });
  const req = { ip: "1.2.3.4" };
  const results = [];
  const res = {
    set() {},
    status(code) {
      results.push(code);
      return { json() {} };
    },
  };
  let passed = 0;
  for (let i = 0; i < 3; i++) limiter(req, res, () => passed++);
  assert.equal(passed, 2);
  assert.deepEqual(results, [429]);
  // Other clients are unaffected
  limiter({ ip: "5.6.7.8" }, res, () => passed++);
  assert.equal(passed, 3);
});

describe("CORS options", () => {
  const check = (options, origin) =>
    new Promise((resolve) => {
      if (options.origin === true) return resolve(true);
      options.origin(origin, (err, allowed) => resolve(allowed));
    });

  test("only allows the configured frontend origin", async () => {
    const options = buildCorsOptions({ NODE_ENV: "production", FRONTEND_URL: "https://clinic.example/" });
    assert.equal(await check(options, "https://clinic.example"), true);
    assert.equal(await check(options, "https://evil.example"), false);
    assert.equal(await check(options, undefined), true);
  });

  test("production with no origin configured allows no browser origin", async () => {
    const options = buildCorsOptions({ NODE_ENV: "production" });
    assert.equal(await check(options, "https://anything.example"), false);
  });

  test("development with nothing configured stays open", async () => {
    assert.equal(await check(buildCorsOptions({ NODE_ENV: "development" }), "http://localhost:5173"), true);
  });
});

describe("initDatabase", () => {
  const loadInitWith = (columns, adminCount) => {
    const queries = [];
    const fakeDb = {
      promise: () => ({
        query: async (sql, params) => {
          queries.push({ sql: sql.replace(/\s+/g, " ").trim(), params });
          if (/SELECT COUNT\(\*\) as count FROM admins/.test(sql)) return [[{ count: adminCount }]];
          if (/SELECT COUNT/.test(sql)) return [[{ count: 1 }]];
          if (/SHOW COLUMNS FROM appointments/.test(sql)) return [columns.map((Field) => ({ Field }))];
          if (/SHOW COLUMNS FROM doctors/.test(sql)) return [["status", "image_url", "availability"].map((Field) => ({ Field }))];
          return [[]];
        },
      }),
    };
    const dbInitPath = require.resolve(path.join(__dirname, "..", "dbInit.js"));
    delete require.cache[dbInitPath];
    stubModule("db.js", fakeDb);
    return { init: require("../dbInit"), queries };
  };

  const existingCols = [
    "patient_name", "email", "consultation_fee", "payment_status", "razorpay_order_id",
    "razorpay_payment_id", "razorpay_signature", "user_id",
  ];

  test("adds the missing admin_notes column", async () => {
    const { init, queries } = loadInitWith(existingCols, 1);
    await init();
    assert.ok(queries.some((q) => q.sql === "ALTER TABLE appointments ADD COLUMN admin_notes TEXT NULL"));
  });

  test("does not seed a default admin when no seed env is set", async () => {
    delete process.env.SEED_ADMIN_EMAIL;
    delete process.env.SEED_ADMIN_PASSWORD;
    const { init, queries } = loadInitWith([...existingCols, "admin_notes"], 0);
    await init();
    assert.ok(!queries.some((q) => q.sql.startsWith("INSERT INTO admins")));
  });

  test("seeds the first admin from env with a bcrypt hash", async () => {
    process.env.SEED_ADMIN_EMAIL = "owner@clinic.example";
    process.env.SEED_ADMIN_PASSWORD = "a-long-enough-password";
    const { init, queries } = loadInitWith([...existingCols, "admin_notes"], 0);
    await init();
    const insert = queries.find((q) => q.sql.startsWith("INSERT INTO admins"));
    assert.ok(insert);
    assert.equal(insert.params[0], "owner@clinic.example");
    assert.notEqual(insert.params[1], "a-long-enough-password");
    assert.equal(await bcrypt.compare("a-long-enough-password", insert.params[1]), true);
    delete process.env.SEED_ADMIN_EMAIL;
    delete process.env.SEED_ADMIN_PASSWORD;
  });

  test("rejects a short seed password", async () => {
    process.env.SEED_ADMIN_EMAIL = "owner@clinic.example";
    process.env.SEED_ADMIN_PASSWORD = "password";
    const { init, queries } = loadInitWith([...existingCols, "admin_notes"], 0);
    await init();
    assert.ok(!queries.some((q) => q.sql.startsWith("INSERT INTO admins")));
    delete process.env.SEED_ADMIN_EMAIL;
    delete process.env.SEED_ADMIN_PASSWORD;
  });
});
