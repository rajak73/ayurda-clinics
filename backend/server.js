require("dotenv").config();

const initDatabase = require("./dbInit");
const { createApp } = require("./app");

const start = async () => {
  // Tokens signed with an empty/undefined secret are forgeable: refuse to start.
  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is not set. Refusing to start.");
    process.exit(1);
  }

  if (process.env.NODE_ENV === "production" && !process.env.CORS_ORIGINS && !process.env.FRONTEND_URL) {
    console.warn("FRONTEND_URL / CORS_ORIGINS not set: browser requests from other origins will be rejected.");
  }

  // Create/upgrade tables BEFORE accepting traffic.
  try {
    await initDatabase();
  } catch (error) {
    console.error("Startup aborted: database initialization failed.");
    process.exit(1);
  }

  const app = createApp();
  const PORT = process.env.PORT || 5001;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

start();
