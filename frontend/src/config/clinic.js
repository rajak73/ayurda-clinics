// The clinic's contact details, used across the site. Edit them here only.
export const CLINIC = {
  name: "Ayurda Clinics",
  phone: "7799889398", // 10-digit mobile, dialled as +91
  whatsapp: "917799889398", // country code + number, no "+"
  hours: "Mon - Sat, 9 AM - 7 PM",
  fee: 500, // consultation fee in ₹; must match CONSULTATION_FEE in backend/controllers/paymentController.js
  address: "", // TODO(owner): full street address; the Contact page shows it and a map once set
};

export const telHref = `tel:+91${CLINIC.phone}`;

export const whatsappHref = (text = `Hi ${CLINIC.name}, I want to book an appointment.`) =>
  `https://wa.me/${CLINIC.whatsapp}?text=${encodeURIComponent(text)}`;
