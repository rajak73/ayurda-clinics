const express = require("express");
const { adminLogin } = require("../controllers/adminController");
const authMiddleware = require("../middleware/authMiddleware");
const db = require("../db");
const { loginRateLimiter } = require("../middleware/rateLimit");

const router = express.Router();

router.post("/login", loginRateLimiter, adminLogin);
router.get("/users", authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.promise().query("SELECT id, name, email, phone, created_at FROM users ORDER BY created_at DESC");

    res.json(rows);
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ success: false, message: "Failed to fetch users" });
  }
});

module.exports = router;