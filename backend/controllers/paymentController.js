const db = require("../db");
const { sendEmail, sendWhatsApp } = require("../utils/notificationHelper");
const { escapeHtml } = require("../utils/escapeHtml");
const {
  MOCK_ORDER_PREFIX,
  hasRazorpayKeys,
  isMockPaymentAllowed,
  isMockOrderId,
  verifyRazorpaySignature,
} = require("../utils/paymentSecurity");

const CONSULTATION_FEE = 500.0; // Standard consultation fee: ₹500

const parseAppointmentId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// Load an appointment only if it belongs to the logged-in patient. Anyone else
// gets "not found", so appointment ids cannot be used to read other patients'
// details or to pay/confirm their bookings.
const findOwnAppointment = async (promiseDb, appointmentId, userId) => {
  const [rows] = await promiseDb.query("SELECT * FROM appointments WHERE id = ? AND user_id = ?", [
    appointmentId,
    userId,
  ]);
  return rows[0] || null;
};

const patientDetailsFor = (appointment) => ({
  name: appointment.patient_name || appointment.name || "",
  phone: appointment.phone || "",
  email: appointment.email || "",
});

// Create Razorpay Order
exports.createOrder = async (req, res) => {
  const appointmentId = parseAppointmentId(req.body && req.body.appointmentId);

  if (!appointmentId) {
    return res.status(400).json({
      success: false,
      message: "Appointment ID is required",
    });
  }

  try {
    const promiseDb = db.promise();
    const appointment = await findOwnAppointment(promiseDb, appointmentId, req.user.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    if (appointment.payment_status === "Paid") {
      return res.status(409).json({
        success: false,
        message: "This appointment is already paid",
      });
    }

    if (!hasRazorpayKeys()) {
      if (!isMockPaymentAllowed()) {
        console.error("Razorpay credentials are not configured; refusing to create a payment order.");
        return res.status(503).json({
          success: false,
          message: "Online payment is temporarily unavailable. Please contact the clinic.",
        });
      }

      console.warn("ALLOW_MOCK_PAYMENTS=true and no Razorpay keys: creating a MOCK order (development only).");
      const mockOrderId = `${MOCK_ORDER_PREFIX}${Date.now()}_${appointmentId}`;

      await promiseDb.query("UPDATE appointments SET razorpay_order_id = ?, consultation_fee = ? WHERE id = ?", [
        mockOrderId,
        CONSULTATION_FEE,
        appointmentId,
      ]);

      return res.json({
        success: true,
        isMockMode: true,
        orderId: mockOrderId,
        amount: CONSULTATION_FEE * 100, // paise
        currency: "INR",
        key: "mock_key_id",
        patientDetails: patientDetailsFor(appointment),
      });
    }

    // Load Razorpay lazily so the backend still starts if the SDK is missing
    const Razorpay = require("razorpay");
    const razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    const order = await razorpayInstance.orders.create({
      amount: CONSULTATION_FEE * 100, // in paise (₹500.00 = 50000 paise)
      currency: "INR",
      receipt: `receipt_appt_${appointmentId}`,
    });

    await promiseDb.query("UPDATE appointments SET razorpay_order_id = ?, consultation_fee = ? WHERE id = ?", [
      order.id,
      CONSULTATION_FEE,
      appointmentId,
    ]);

    res.json({
      success: true,
      isMockMode: false,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      key: process.env.RAZORPAY_KEY_ID,
      patientDetails: patientDetailsFor(appointment),
    });
  } catch (error) {
    console.error("Error creating payment order:", error);
    res.status(500).json({
      success: false,
      message: "Error creating payment order",
    });
  }
};

const sendConfirmationNotifications = async (appt, paymentId) => {
  const name = appt.patient_name || appt.name || "";
  const dateText = appt.preferred_date ? new Date(appt.preferred_date).toLocaleDateString() : "To be confirmed";

  if (appt.email) {
    const emailBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 16px;">
          <h2 style="color: #0f766e; text-align: center;">Ayurda Clinics Booking Confirmation</h2>
          <p>Dear <strong>${escapeHtml(name)}</strong>,</p>
          <p>Thank you for booking with us. Your appointment inquiry has been paid and confirmed successfully!</p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #718096;"><strong>Department:</strong></td>
              <td style="padding: 8px 0;">${escapeHtml(appt.department)}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #718096;"><strong>Preferred Date:</strong></td>
              <td style="padding: 8px 0;">${escapeHtml(dateText)}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #718096;"><strong>Preferred Session:</strong></td>
              <td style="padding: 8px 0;">${escapeHtml(appt.preferred_time || "Not selected")}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #718096;"><strong>Payment Status:</strong></td>
              <td style="padding: 8px 0; color: #16a34a; font-weight: bold;">Paid (₹500.00)</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #718096;"><strong>Transaction ID:</strong></td>
              <td style="padding: 8px 0; font-family: monospace;">${escapeHtml(paymentId)}</td>
            </tr>
          </table>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;">
          <p style="text-align: center; color: #718096; font-size: 12px;">This is an automated confirmation email. For any queries, call us at 7799889398.</p>
        </div>
      `;
    await sendEmail(appt.email, "Appointment Confirmed - Ayurda Clinics", emailBody);
  }

  const whatsappMsg = `Hi ${name}, your Ayurda Clinics appointment for ${appt.department} on ${dateText} (${appt.preferred_time || "Anytime"}) is CONFIRMED. Payment of ₹500 is successfully verified. Txn ID: ${paymentId}. Thank you!`;
  await sendWhatsApp(appt.phone, whatsappMsg);
};

// Verify Signature and Confirm Appointment Payment
exports.verifyPayment = async (req, res) => {
  const body = req.body || {};
  const appointmentId = parseAppointmentId(body.appointmentId);
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
  // NOTE: body.isMockPayment is deliberately ignored. Whether a payment may be
  // a mock is decided only by server configuration (see paymentSecurity.js).

  if (
    !appointmentId ||
    typeof razorpay_order_id !== "string" ||
    !razorpay_order_id ||
    typeof razorpay_payment_id !== "string" ||
    !razorpay_payment_id
  ) {
    return res.status(400).json({
      success: false,
      message: "Missing verification details",
    });
  }

  try {
    const promiseDb = db.promise();
    const appointment = await findOwnAppointment(promiseDb, appointmentId, req.user.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    // The order being paid must be the one this server created for this appointment.
    if (!appointment.razorpay_order_id || appointment.razorpay_order_id !== razorpay_order_id) {
      return res.status(400).json({
        success: false,
        message: "Payment order does not match this appointment",
      });
    }

    if (appointment.payment_status === "Paid") {
      return res.json({
        success: true,
        message: "Payment already verified for this appointment",
      });
    }

    // 1. Signature Verification
    let storedSignature;
    if (isMockOrderId(razorpay_order_id)) {
      if (!isMockPaymentAllowed()) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment signature verification failed",
        });
      }
      console.warn("Accepting MOCK payment (development only) for order:", razorpay_order_id);
      storedSignature = "mock_sig";
    } else {
      if (!process.env.RAZORPAY_KEY_SECRET) {
        return res.status(500).json({
          success: false,
          message: "Payment configuration missing on server",
        });
      }

      const valid = verifyRazorpaySignature({
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
        secret: process.env.RAZORPAY_KEY_SECRET,
      });

      if (!valid) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment signature verification failed",
        });
      }
      storedSignature = razorpay_signature;
    }

    // 2. Mark as paid. The payment_status guard makes this idempotent, so a
    // repeated verify call cannot send duplicate confirmations.
    const [updateResult] = await promiseDb.query(
      `UPDATE appointments SET
        payment_status = 'Paid',
        status = 'Confirmed',
        razorpay_payment_id = ?,
        razorpay_signature = ?
      WHERE id = ? AND user_id = ? AND razorpay_order_id = ? AND payment_status <> 'Paid'`,
      [razorpay_payment_id, storedSignature, appointmentId, req.user.id, razorpay_order_id]
    );

    if (updateResult && updateResult.affectedRows === 0) {
      return res.json({
        success: true,
        message: "Payment already verified for this appointment",
      });
    }

    res.json({
      success: true,
      message: "Payment verified and appointment confirmed successfully",
    });

    // Notifications must not turn a verified payment into an error response.
    try {
      await sendConfirmationNotifications(appointment, razorpay_payment_id);
    } catch (notifyError) {
      console.error("[Payment] Confirmation notification failed (non-fatal):", notifyError.message);
    }
  } catch (error) {
    console.error("Error verifying payment:", error);
    res.status(500).json({
      success: false,
      message: "Error verifying payment",
    });
  }
};
