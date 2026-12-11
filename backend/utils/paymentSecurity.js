const crypto = require("crypto");

const MOCK_ORDER_PREFIX = "mock_order_";

const hasRazorpayKeys = (env = process.env) => Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);

// Mock (fake) payments exist only for local development without Razorpay keys.
// They are allowed ONLY when the server operator opts in explicitly with
// ALLOW_MOCK_PAYMENTS=true, NODE_ENV is not "production", and no real
// Razorpay keys are configured. What the client sends never decides this.
const isMockPaymentAllowed = (env = process.env) =>
  env.ALLOW_MOCK_PAYMENTS === "true" && env.NODE_ENV !== "production" && !hasRazorpayKeys(env);

const isMockOrderId = (orderId) => typeof orderId === "string" && orderId.startsWith(MOCK_ORDER_PREFIX);

// Razorpay signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret), hex.
// Compared in constant time to avoid timing side channels.
const verifyRazorpaySignature = ({ orderId, paymentId, signature, secret }) => {
  if (![orderId, paymentId, signature, secret].every((v) => typeof v === "string" && v.length > 0)) {
    return false;
  }
  const expected = crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const givenBuf = Buffer.from(signature, "utf8");
  if (expectedBuf.length !== givenBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, givenBuf);
};

module.exports = {
  MOCK_ORDER_PREFIX,
  hasRazorpayKeys,
  isMockPaymentAllowed,
  isMockOrderId,
  verifyRazorpaySignature,
};
