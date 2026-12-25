import { CLINIC } from "../config/clinic";

const options = [
  [false, "Pay online now"],
  [true, "Pay at the clinic"],
];

// Lets a signed-in patient pay the consultation fee online or at the clinic.
function PaymentChoice({ payAtClinic, onChange }) {
  return (
    <fieldset className="grid gap-2 sm:grid-cols-2">
      <legend className="mb-1 text-xs font-bold uppercase text-gray-500">Consultation fee ₹{CLINIC.fee}</legend>
      {options.map(([value, label]) => (
        <label
          key={label}
          className="flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-3 has-[:checked]:border-teal-700 has-[:checked]:bg-teal-50"
        >
          <input
            type="radio"
            name="payment"
            className="accent-teal-700"
            checked={payAtClinic === value}
            onChange={() => onChange(value)}
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

export default PaymentChoice;
