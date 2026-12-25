import { Link } from "react-router-dom";
import { departments, useBookingForm } from "../hooks/useBookingForm";
import { CLINIC } from "../config/clinic";
import PaymentChoice from "../components/PaymentChoice";
import { CalendarCheck, MessageCircle } from "lucide-react";

function Appointment() {
  const {
    formData,
    isLoggedIn,
    payAtClinic,
    setPayAtClinic,
    submitLabel,
    loading,
    successMsg,
    errorMsg,
    handleChange,
    handleSubmit,
    getDepartmentWhatsAppLink,
  } = useBookingForm("/login?redirect=book-appointment");

  return (
    <main className="bg-gray-50 min-h-[85vh] py-12 px-5">
      <div className="mx-auto max-w-xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">
            Book an Appointment
          </h1>
          <p className="mt-3 text-gray-600">
            Select a department and date. The consultation fee is ₹{CLINIC.fee}, paid online or at the clinic.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-gray-100 bg-white p-6 shadow-md md:p-8"
        >
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-100 text-teal-700">
              <CalendarCheck size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Inquiry & Booking Form
              </h2>
              <p className="text-sm text-gray-500">
                {isLoggedIn ? (
                  "Your details are filled in from your profile."
                ) : (
                  <>
                    No account needed: we'll call you back.{" "}
                    <Link to="/login?redirect=book-appointment" className="text-teal-700 underline">Sign in</Link> to pay online.
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="grid gap-4">
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase">Patient Name</label>
              <input
                className="mt-1 w-full rounded-xl border px-4 py-3 outline-none focus:border-teal-700 bg-white read-only:bg-gray-50 read-only:text-gray-500 read-only:cursor-not-allowed"
                placeholder="Full Name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                readOnly={isLoggedIn}
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 uppercase">Phone Number</label>
              <input
                className="mt-1 w-full rounded-xl border px-4 py-3 outline-none focus:border-teal-700 bg-white read-only:bg-gray-50 read-only:text-gray-500 read-only:cursor-not-allowed"
                placeholder="10-digit Phone Number"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                maxLength="10"
                readOnly={isLoggedIn}
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 uppercase">Email Address</label>
              <input
                className="mt-1 w-full rounded-xl border px-4 py-3 outline-none focus:border-teal-700 bg-white read-only:bg-gray-50 read-only:text-gray-500 read-only:cursor-not-allowed"
                placeholder={isLoggedIn ? "Email Address" : "Email Address (optional)"}
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                readOnly={isLoggedIn}
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 uppercase">Department</label>
              <select
                className="mt-1 w-full rounded-xl border px-4 py-3 outline-none focus:border-teal-700 bg-white"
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
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase">Preferred Date</label>
                <input
                  type="date"
                  className="mt-1 w-full rounded-xl border px-4 py-3 outline-none focus:border-teal-700 bg-white"
                  name="preferred_date"
                  value={formData.preferred_date}
                  onChange={handleChange}
                />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-500 uppercase">Preferred Time</label>
                <select
                  className="mt-1 w-full rounded-xl border px-4 py-3 outline-none focus:border-teal-700 bg-white"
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
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 uppercase">Message / Concern (Optional)</label>
              <textarea
                className="mt-1 w-full rounded-xl border px-4 py-3 outline-none focus:border-teal-700 bg-white"
                rows="4"
                placeholder="Explain your symptoms or reasons for visit..."
                name="message"
                value={formData.message}
                onChange={handleChange}
              ></textarea>
            </div>

            {isLoggedIn && <PaymentChoice payAtClinic={payAtClinic} onChange={setPayAtClinic} />}

            {successMsg && (
              <p className="rounded-xl bg-green-50 border border-green-100 px-4 py-3 text-green-700 text-sm font-semibold">
                {successMsg}
              </p>
            )}

            {errorMsg && (
              <p className="rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-red-700 text-sm font-semibold">
                {errorMsg}
              </p>
            )}

            <button
              disabled={loading}
              className="mt-2 w-full rounded-full bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800 disabled:bg-gray-400 transition"
            >
              {loading ? "Submitting..." : submitLabel}
            </button>

            <a
              href={getDepartmentWhatsAppLink()}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 rounded-full bg-green-650 px-5 py-3 font-semibold text-white hover:bg-green-700 transition"
            >
              <MessageCircle size={20} />
              Continue on WhatsApp
            </a>
          </div>
        </form>
      </div>
    </main>
  );
}

export default Appointment;
