const express = require("express");
const cors = require("cors");
const path = require("path");

// Import Routes
const appointmentRoutes = require("./routes/appointmentRoutes");
const adminRoutes = require("./routes/adminRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const serviceRoutes = require("./routes/serviceRoutes");
const testimonialRoutes = require("./routes/testimonialRoutes");
const faqRoutes = require("./routes/faqRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const userRoutes = require("./routes/userRoutes");

// Allowed browser origins: CORS_ORIGINS (comma-separated) or FRONTEND_URL.
// In development with neither set, every origin is allowed (old behaviour).
const parseAllowedOrigins = (env = process.env) =>
  (env.CORS_ORIGINS || env.FRONTEND_URL || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

const buildCorsOptions = (env = process.env) => {
  const allowed = parseAllowedOrigins(env);
  if (allowed.length === 0 && env.NODE_ENV !== "production") {
    return { origin: true };
  }
  return {
    origin(origin, callback) {
      // Requests without an Origin header (curl, server-to-server, health checks) are allowed.
      if (!origin || allowed.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
  };
};

// TRUST_PROXY: number of proxy hops (default 1), "true"/"false", or an IP/subnet list.
const parseTrustProxy = (value) => {
  if (value === undefined || value === "") return 1;
  if (/^\d+$/.test(value)) return Number(value);
  if (value === "true") return true;
  if (value === "false") return false;
  return value;
};

const createApp = (env = process.env) => {
  const app = express();

  // Render/Railway sit behind a proxy; trust it so req.ip (used by the login
  // rate limiter) is the real client address, not the proxy's.
  app.set("trust proxy", parseTrustProxy(env.TRUST_PROXY));
  app.disable("x-powered-by");

  app.use(cors(buildCorsOptions(env)));

  // Support JSON payloads up to 10MB (for base64 image uploads)
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ limit: "10mb", extended: true }));

  // Serve uploads folder statically
  app.use("/uploads", express.static(path.join(__dirname, "public", "uploads")));

  // Register API Routes
  app.use("/api/appointments", appointmentRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/doctors", doctorRoutes);
  app.use("/api/services", serviceRoutes);
  app.use("/api", testimonialRoutes); // Testimonials and Success Stories are mounted here
  app.use("/api/faqs", faqRoutes);
  app.use("/api/payments", paymentRoutes);
  app.use("/api/users", userRoutes);

  app.get("/", (req, res) => {
    res.send("Ayurda Clinics Backend Running");
  });

  app.get("/test", (req, res) => {
    res.json({ message: "Backend Working" });
  });

  // Last-resort error handler: log details, return a generic message.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error("Unhandled error:", err);
    const status = err.status || err.statusCode || 500;
    res.status(status).json({
      success: false,
      message: status === 500 ? "Internal server error" : err.message,
    });
  });

  return app;
};

module.exports = { createApp, buildCorsOptions, parseAllowedOrigins };
