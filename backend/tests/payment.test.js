const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { stubModule, createFakeDb } = require("./helpers");

process.env.JWT_SECRET = "test-secret";

const fake = createFakeDb();
const sent = { emails: [], whatsapp: [] };
stubModule("db.js", fake.db);
stubModule("utils/notificationHelper.js", {
  sendEmail: async (...args) => sent.emails.push(args),
  sendWhatsApp: async (...args) => sent.whatsapp.push(args),
});

const { createApp } = require("../app");

const PATIENT_ID = 7;
const OTHER_PATIENT_ID = 8;
const tokenFor = (id, role = "patient") => jwt.sign({ id, email: `p${id}@test.local`, role }, process.env.JWT_SECRET);

let server;
let baseUrl;

const post = (path, body, token) =>
  fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });

const resetEnv = () => {
  delete process.env.RAZORPAY_KEY_ID;
  delete process.env.RAZORPAY_KEY_SECRET;
  delete process.env.ALLOW_MOCK_PAYMENTS;
  process.env.NODE_ENV = "production";
};

before(async () => {
  server = createApp({ NODE_ENV: "test" }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

beforeEach(() => {
  resetEnv();
  sent.emails.length = 0;
  sent.whatsapp.length = 0;
  fake.state.appointments = [
    {
      id: 1,
      user_id: PATIENT_ID,
      patient_name: "Asha",
      email: "asha@test.local",
      phone: "9999999999",
      department: "Dermatology",
      preferred_date: null,
      preferred_time: null,
      status: "Pending",
      payment_status: "Unpaid",
      razorpay_order_id: "order_real_1",
    },
    {
      id: 2,
      user_id: OTHER_PATIENT_ID,
      patient_name: "Someone Else",
      email: "else@test.local",
      phone: "8888888888",
      department: "Eye Care",
      status: "Pending",
      payment_status: "Unpaid",
      razorpay_order_id: "order_real_2",
    },
  ];
});

const sign = (orderId, paymentId, secret) =>
  crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");

describe("POST /api/payments/verify", () => {
  test("requires a logged-in patient", async () => {
    const res = await post("/api/payments/verify", {
      appointmentId: 1,
      razorpay_order_id: "order_real_1",
      razorpay_payment_id: "pay_1",
      isMockPayment: true,
    });
    assert.equal(res.status, 401);
    assert.equal(fake.state.appointments[0].payment_status, "Unpaid");
  });

  test("ignores isMockPayment from the client (regression for free 'paid' bookings)", async () => {
    process.env.RAZORPAY_KEY_SECRET = "rzp_secret";
    const res = await post(
      "/api/payments/verify",
      { appointmentId: 1, razorpay_order_id: "order_real_1", razorpay_payment_id: "pay_1", isMockPayment: true },
      tokenFor(PATIENT_ID)
    );
    assert.equal(res.status, 400);
    assert.equal(fake.state.appointments[0].payment_status, "Unpaid");
    assert.equal(fake.state.appointments[0].status, "Pending");
  });

  test("rejects a mock order id when mock payments are not explicitly enabled", async () => {
    fake.state.appointments[0].razorpay_order_id = "mock_order_123_1";
    process.env.NODE_ENV = "development";
    const res = await post(
      "/api/payments/verify",
      { appointmentId: 1, razorpay_order_id: "mock_order_123_1", razorpay_payment_id: "pay_x", isMockPayment: true },
      tokenFor(PATIENT_ID)
    );
    assert.equal(res.status, 400);
    assert.equal(fake.state.appointments[0].payment_status, "Unpaid");
  });

  test("cannot confirm another patient's appointment", async () => {
    process.env.RAZORPAY_KEY_SECRET = "rzp_secret";
    const res = await post(
      "/api/payments/verify",
      {
        appointmentId: 2,
        razorpay_order_id: "order_real_2",
        razorpay_payment_id: "pay_2",
        razorpay_signature: sign("order_real_2", "pay_2", "rzp_secret"),
      },
      tokenFor(PATIENT_ID)
    );
    assert.equal(res.status, 404);
    assert.equal(fake.state.appointments[1].payment_status, "Unpaid");
  });

  test("rejects an order id that is not the one stored for the appointment", async () => {
    process.env.RAZORPAY_KEY_SECRET = "rzp_secret";
    const res = await post(
      "/api/payments/verify",
      {
        appointmentId: 1,
        razorpay_order_id: "order_other",
        razorpay_payment_id: "pay_1",
        razorpay_signature: sign("order_other", "pay_1", "rzp_secret"),
      },
      tokenFor(PATIENT_ID)
    );
    assert.equal(res.status, 400);
    assert.equal(fake.state.appointments[0].payment_status, "Unpaid");
  });

  test("rejects a wrong signature", async () => {
    process.env.RAZORPAY_KEY_SECRET = "rzp_secret";
    const res = await post(
      "/api/payments/verify",
      { appointmentId: 1, razorpay_order_id: "order_real_1", razorpay_payment_id: "pay_1", razorpay_signature: "deadbeef" },
      tokenFor(PATIENT_ID)
    );
    assert.equal(res.status, 400);
    assert.equal(fake.state.appointments[0].payment_status, "Unpaid");
  });

  test("accepts a valid Razorpay signature and confirms the appointment once", async () => {
    process.env.RAZORPAY_KEY_SECRET = "rzp_secret";
    const body = {
      appointmentId: 1,
      razorpay_order_id: "order_real_1",
      razorpay_payment_id: "pay_1",
      razorpay_signature: sign("order_real_1", "pay_1", "rzp_secret"),
    };
    const res = await post("/api/payments/verify", body, tokenFor(PATIENT_ID));
    assert.equal(res.status, 200);
    assert.equal(fake.state.appointments[0].payment_status, "Paid");
    assert.equal(fake.state.appointments[0].status, "Confirmed");

    // Repeat call is idempotent and does not re-send notifications
    await new Promise((r) => setImmediate(r));
    const emailsAfterFirst = sent.emails.length;
    const again = await post("/api/payments/verify", body, tokenFor(PATIENT_ID));
    assert.equal(again.status, 200);
    await new Promise((r) => setImmediate(r));
    assert.equal(sent.emails.length, emailsAfterFirst);
  });

  test("mock flow works only with ALLOW_MOCK_PAYMENTS=true outside production", async () => {
    process.env.NODE_ENV = "development";
    process.env.ALLOW_MOCK_PAYMENTS = "true";
    const orderRes = await post("/api/payments/order", { appointmentId: 1 }, tokenFor(PATIENT_ID));
    assert.equal(orderRes.status, 200);
    const order = await orderRes.json();
    assert.equal(order.isMockMode, true);

    const res = await post(
      "/api/payments/verify",
      { appointmentId: 1, razorpay_order_id: order.orderId, razorpay_payment_id: "mock_pay_1" },
      tokenFor(PATIENT_ID)
    );
    assert.equal(res.status, 200);
    assert.equal(fake.state.appointments[0].payment_status, "Paid");
  });
});

describe("POST /api/payments/order", () => {
  test("requires a logged-in patient", async () => {
    const res = await post("/api/payments/order", { appointmentId: 2 });
    assert.equal(res.status, 401);
  });

  test("does not reveal another patient's details", async () => {
    const res = await post("/api/payments/order", { appointmentId: 2 }, tokenFor(PATIENT_ID));
    assert.equal(res.status, 404);
    const json = await res.json();
    assert.ok(!JSON.stringify(json).includes("Someone Else"));
    assert.ok(!JSON.stringify(json).includes("8888888888"));
  });

  test("returns 503 instead of a mock order when Razorpay is not configured in production", async () => {
    process.env.ALLOW_MOCK_PAYMENTS = "true"; // ignored in production
    const res = await post("/api/payments/order", { appointmentId: 1 }, tokenFor(PATIENT_ID));
    assert.equal(res.status, 503);
  });

  test("admin tokens are not accepted as patient tokens", async () => {
    const res = await post("/api/payments/order", { appointmentId: 1 }, tokenFor(1, "admin"));
    assert.equal(res.status, 403);
  });
});
