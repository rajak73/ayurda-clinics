import { CLINIC, telHref, whatsappHref } from "../config/clinic";

function Footer() {
  return (
    <footer className="bg-teal-950 text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 md:grid-cols-3">
        <div>
          <h2 className="text-2xl font-bold">Ayurda Clinics</h2>
          <p className="mt-3 text-teal-100">
            Patient-focused care for Dental, Dermatology, IVF and Eye Care.
          </p>
        </div>

        <div>
          <h3 className="text-lg font-semibold">Departments</h3>
          <ul className="mt-3 space-y-2 text-teal-100">
            <li>Dental Care</li>
            <li>Dermatology</li>
            <li>IVF & Fertility</li>
            <li>Eye Care</li>
          </ul>
        </div>

        <div>
          <h3 className="text-lg font-semibold">Contact</h3>
          <a href={telHref} className="mt-3 block text-teal-100 hover:text-white">Phone: {CLINIC.phone}</a>
          <a href={whatsappHref()} target="_blank" rel="noreferrer" className="block text-teal-100 hover:text-white">
            WhatsApp: {CLINIC.phone}
          </a>
          <p className="text-teal-100">Timing: {CLINIC.hours}</p>
          {CLINIC.address && <p className="text-teal-100">{CLINIC.address}</p>}
        </div>
      </div>

      <div className="border-t border-teal-800 py-4 text-center text-sm text-teal-100">
        © 2026 Ayurda Clinics. All rights reserved.
      </div>
    </footer>
  );
}

export default Footer;