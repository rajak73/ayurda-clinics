const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { stubModule, createFakeDb } = require("./helpers");

process.env.JWT_SECRET = "test-secret";

const fake = createFakeDb();
const sent = [];
stubModule("db.js", fake.db);
stubModule("utils/notificationService.js", {
  sendAppointmentNotifications: async (details) => sent.push(details),
});

const { createApp } = require("../app");
const { callbackRateLimiter } = require("../middleware/rateLimit");

let server;
let baseUrl;

const request = (body) =>
  fetch(`${baseUrl}/api/appointments/request`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const valid = { name: "Asha", phone: "9876543210", department: "Dermatology", preferred_date: "2027-01-10" };

before(async () => {
  server = createApp({ NODE_ENV: "test" }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

beforeEach(() => {
  fake.state.appointments = [];
  sent.length = 0;
  callbackRateLimiter.reset();
});

test("a visitor without an account can request a call back", async () => {
  const res = await request({ ...valid, message: "Acne on cheeks" });
  assert.equal(res.status, 201);

  const [appt] = fake.state.appointments;
  assert.equal(appt.patient_name, "Asha");
  assert.equal(appt.user_id, null);
  assert.equal(appt.payment_status, "Pay at clinic");
  assert.equal(appt.message, "Acne on cheeks");

  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(sent.length, 1, "the clinic is alerted");
  assert.equal(sent[0].appointmentId, appt.id);
  assert.equal(sent[0].email, null, "no 'appointment confirmed' email to the patient");
});

test("rejects a missing name, bad mobile number or missing department", async () => {
  for (const body of [
    { ...valid, name: " " },
    { ...valid, phone: "12345" },
    { ...valid, phone: "98765432101" },
    { ...valid, department: "" },
  ]) {
    assert.equal((await request(body)).status, 400, JSON.stringify(body));
  }
  assert.equal(fake.state.appointments.length, 0);
});

test("ignores client attempts to mark the request paid or attach a user", async () => {
  await request({ ...valid, payment_status: "Paid", user_id: 1, status: "Confirmed" });
  const [appt] = fake.state.appointments;
  assert.equal(appt.payment_status, "Pay at clinic");
  assert.equal(appt.user_id, null);
  assert.equal(appt.status, "Pending");
});

test("is rate limited per IP", async () => {
  for (let i = 0; i < 5; i++) assert.equal((await request(valid)).status, 201);
  assert.equal((await request(valid)).status, 429);
});
