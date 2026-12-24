import { departments, useBookingForm } from "../hooks/useBookingForm";
import {
  MapPin,
  Phone,
  Clock,
  MessageCircle,
  CalendarCheck,
} from "lucide-react";

function Contact() {
  const {
    formData,
    isLoggedIn,
    loading,
    successMsg,
    errorMsg,
    handleChange,
    handleSubmit,
    getDepartmentWhatsAppLink,
  } = useBookingForm("/login?redirect=contact");

  return (
    <main className="bg-gray-50">
      <section className="bg-teal-50 px-5 py-16">
        <div className="mx-auto max-w-7xl text-center">
          <h1 className="text-4xl font-bold text-gray-900 md:text-5xl">
            Contact & Appointment Inquiry
          </h1>

          <p className="mx-auto mt-4 max-w-3xl text-lg text-gray-600">
            Submit your appointment request or connect with Ayurda Clinics
            through WhatsApp.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:grid-cols-3">
        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-100 text-teal-700">
            <Phone size={28} />
          </div>
          <h2 className="mt-4 text-xl font-bold text-gray-900">Call Us</h2>
          <p className="mt-2 text-gray-600">7799889398</p>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-100 text-teal-700">
            <Clock size={28} />
          </div>
          <h2 className="mt-4 text-xl font-bold text-gray-900">
            Clinic Timing
          </h2>
          <p className="mt-2 text-gray-600">Mon - Sat, 9 AM - 7 PM</p>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-100 text-teal-700">
            <MapPin size={28} />
          </div>
          <h2 className="mt-4 text-xl font-bold text-gray-900">Location</h2>
          <p className="mt-2 text-gray-600">
            Add clinic address here after client confirms.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-5 pb-16 md:grid-cols-2">
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm md:p-8"
        >
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-100 text-teal-700">
              <CalendarCheck size={24} />
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                Book Appointment Inquiry
              </h2>
              <p className="text-gray-600">
                Our clinic team will contact you soon.
              </p>
            </div>
          </div>

          <div className="grid gap-4">
            <input
              className="rounded-xl border px-4 py-3 outline-none focus:border-teal-700 bg-white read-only:bg-gray-50 read-only:text-gray-500 read-only:cursor-not-allowed"
              placeholder="Full Name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              readOnly={isLoggedIn}
            />

            <input
              className="rounded-xl border px-4 py-3 outline-none focus:border-teal-700 bg-white read-only:bg-gray-50 read-only:text-gray-500 read-only:cursor-not-allowed"
              placeholder="10-digit Phone Number"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              maxLength="10"
              readOnly={isLoggedIn}
            />

            <input
              className="rounded-xl border px-4 py-3 outline-none focus:border-teal-700 bg-white read-only:bg-gray-50 read-only:text-gray-500 read-only:cursor-not-allowed"
              placeholder="Email Address"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              readOnly={isLoggedIn}
            />

            <select
              className="rounded-xl border px-4 py-3 outline-none focus:border-teal-700"
              name="department"
              value={formData.department}
              onChange={handleChange}
            >
              <option value="">Select Department</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <div className="grid gap-4 md:grid-cols-2">
              <input
                type="date"
                className="rounded-xl border px-4 py-3 outline-none focus:border-teal-700"
                name="preferred_date"
                value={formData.preferred_date}
                onChange={handleChange}
              />

              <select
                className="rounded-xl border px-4 py-3 outline-none focus:border-teal-700"
                name="preferred_time"
                value={formData.preferred_time}
                onChange={handleChange}
              >
                <option value="">Preferred Time</option>
                <option value="Morning">Morning</option>
                <option value="Afternoon">Afternoon</option>
                <option value="Evening">Evening</option>
              </select>
            </div>

            <textarea
              className="rounded-xl border px-4 py-3 outline-none focus:border-teal-700"
              rows="5"
              placeholder="Message / Concern"
              name="message"
              value={formData.message}
              onChange={handleChange}
            ></textarea>

            {successMsg && (
              <p className="rounded-xl bg-green-100 px-4 py-3 text-green-700">
                {successMsg}
              </p>
            )}

            {errorMsg && (
              <p className="rounded-xl bg-red-100 px-4 py-3 text-red-700">
                {errorMsg}
              </p>
            )}

            <button
              disabled={loading}
              className="rounded-full bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800 disabled:bg-gray-400"
            >
              {loading ? "Submitting..." : "Submit Inquiry"}
            </button>

            <a
              href={getDepartmentWhatsAppLink()}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 rounded-full bg-green-600 px-5 py-3 font-semibold text-white hover:bg-green-700"
            >
              <MessageCircle size={20} />
              Continue on WhatsApp
            </a>
          </div>
        </form>

        <div className="rounded-3xl bg-white p-6 shadow-sm md:p-8">
          <h2 className="text-2xl font-bold text-teal-800">
            Ayurda Clinics
          </h2>

          <p className="mt-4 text-gray-700">
            Contact our clinic team for appointment inquiries across Dental,
            Dermatology, IVF and Eye Care.
          </p>

          <div className="mt-6 space-y-3 text-gray-700">
            <p>
              <strong>Phone:</strong> 7799889398
            </p>
            <p>
              <strong>WhatsApp:</strong> 7799889398
            </p>
            <p>
              <strong>Timing:</strong> Mon - Sat, 9 AM - 7 PM
            </p>
            <p>
              <strong>Address:</strong> Add clinic address here
            </p>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border">
            <iframe
              title="Ayurda Clinics Location"
              src="https://www.google.com/maps?q=Hyderabad&output=embed"
              width="100%"
              height="300"
              loading="lazy"
              className="border-0"
              allowFullScreen=""
              referrerPolicy="no-referrer-when-downgrade"
            ></iframe>
          </div>

          <p className="mt-3 text-sm text-gray-500">
            Replace this map with the actual clinic Google Maps location after
            the client shares the address.
          </p>
        </div>
      </section>
    </main>
  );
}

export default Contact;