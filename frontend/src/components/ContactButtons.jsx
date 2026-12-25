import { MessageCircle, Phone } from "lucide-react";
import { telHref, whatsappHref } from "../config/clinic";

const pill = "flex items-center gap-2 rounded-full px-5 py-3 font-semibold text-white shadow-lg";

function ContactButtons() {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      <a href={telHref} className={`${pill} bg-teal-700 hover:bg-teal-800`}>
        <Phone size={20} />
        Call
      </a>
      <a href={whatsappHref()} target="_blank" rel="noreferrer" className={`${pill} bg-green-600 hover:bg-green-700`}>
        <MessageCircle size={20} />
        WhatsApp
      </a>
    </div>
  );
}

export default ContactButtons;
