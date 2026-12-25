const express = require("express");
const {
  createAppointment,
  requestCallback,
  getAppointments,
  updateAppointmentStatus,
  deleteAppointment,
  updateAdminNotes,
} = require("../controllers/appointmentController");

const authMiddleware = require("../middleware/authMiddleware");
const patientAuthMiddleware = require("../middleware/patientAuthMiddleware");
const { callbackRateLimiter } = require("../middleware/rateLimit");

const router = express.Router();

router.post("/", patientAuthMiddleware, createAppointment);
router.post("/request", callbackRateLimiter, requestCallback);

router.get("/", authMiddleware, getAppointments);
router.patch("/:id/status", authMiddleware, updateAppointmentStatus);
router.patch("/:id/notes", authMiddleware, updateAdminNotes);
router.delete("/:id", authMiddleware, deleteAppointment);

module.exports = router;