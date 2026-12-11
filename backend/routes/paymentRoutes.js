const express = require("express");
const router = express.Router();

const { createOrder, verifyPayment } = require("../controllers/paymentController");
const patientAuthMiddleware = require("../middleware/patientAuthMiddleware");

// Both endpoints require a logged-in patient; the controller additionally
// checks that the appointment belongs to that patient.
router.post("/order", patientAuthMiddleware, createOrder);
router.post("/verify", patientAuthMiddleware, verifyPayment);

module.exports = router;
