import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

export const departments = [
  "Dental Care",
  "Dermatology",
  "IVF & Fertility",
  "Eye Care",
];

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

// Booking form state, checks and payment, shared by the Appointment and Contact pages.
// loginPath is where a visitor who isn't signed in is sent.
export function useBookingForm(loginPath) {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    department: "",
    preferred_date: "",
    preferred_time: "",
    message: "",
    user_id: null,
  });

  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("patientToken");
    const userStr = localStorage.getItem("patientUser");
    if (!token) {
      navigate(loginPath);
      return;
    }
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        setIsLoggedIn(true);
        setFormData((prev) => ({
          ...prev,
          name: user.name || "",
          phone: user.phone || "",
          email: user.email || "",
          user_id: user.id || null,
        }));
      } catch (err) {
        console.error("Error parsing patientUser from localStorage", err);
      }
    }
  }, [navigate, loginPath]);

  const resetForm = () => {
    const userStr = localStorage.getItem("patientUser");
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        setFormData({
          name: user.name || "",
          phone: user.phone || "",
          email: user.email || "",
          department: "",
          preferred_date: "",
          preferred_time: "",
          message: "",
          user_id: user.id || null,
        });
        return;
      } catch (e) {
        console.error("Error resetting form with logged in user details", e);
      }
    }
    setFormData({
      name: "",
      phone: "",
      email: "",
      department: "",
      preferred_date: "",
      preferred_time: "",
      message: "",
      user_id: null,
    });
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      return "Please enter your full name.";
    }

    if (!formData.phone.trim()) {
      return "Please enter your phone number.";
    }

    if (!/^[6-9]\d{9}$/.test(formData.phone)) {
      return "Please enter a valid 10-digit Indian mobile number.";
    }

    if (!formData.department) {
      return "Please select a department.";
    }

    if (!formData.preferred_date) {
      return "Please select a preferred appointment date.";
    }

    return "";
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const getDepartmentWhatsAppLink = () => {
    const phone = "917799889398";
    const departmentText = formData.department || "appointment inquiry";
    const message = `Hi Ayurda Clinics, I want to book an appointment for ${departmentText}. My name is ${formData.name || "Patient"}.`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSuccessMsg("");
    setErrorMsg("");

    const validationError = validateForm();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setLoading(true);

    try {
      // 1. Create Appointment
      const res = await api.post("/appointments", formData);
      const appointmentId = res.data.appointmentId;

      // 2. Create Payment Order
      const orderRes = await api.post("/payments/order", { appointmentId });
      const orderData = orderRes.data;

      // 3. Check for Mock Mode
      if (orderData.isMockMode) {
        const confirmPayment = window.confirm(
          `[DEVELOPER MODE]: Razorpay API keys not configured in backend .env.\n\nClick OK to simulate a SUCCESSFUL payment of ₹500.\nClick Cancel to simulate a CANCELLED payment.`
        );

        if (confirmPayment) {
          await api.post("/payments/verify", {
            appointmentId,
            razorpay_order_id: orderData.orderId,
            razorpay_payment_id: `pay_mock_${Date.now()}`,
            razorpay_signature: "mock_sig",
            isMockPayment: true,
          });

          setSuccessMsg("Appointment booked & mock payment verified successfully!");
          resetForm();
        } else {
          setErrorMsg("Payment cancelled. Appointment inquiry saved as Unpaid.");
        }
        setLoading(false);
        return;
      }

      // 4. Real Razorpay Mode
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        alert("Razorpay SDK failed to load. Please check your network connection.");
        setLoading(false);
        return;
      }

      const options = {
        key: orderData.key,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Ayurda Clinics",
        description: `Consultation Fee - ${formData.department}`,
        order_id: orderData.orderId,
        handler: async (response) => {
          try {
            setLoading(true);
            await api.post("/payments/verify", {
              appointmentId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              isMockPayment: false,
            });

            setSuccessMsg("Appointment booked & payment completed successfully!");
            resetForm();
          } catch (err) {
            console.error("Signature verification error:", err);
            setErrorMsg("Payment signature verification failed.");
          } finally {
            setLoading(false);
          }
        },
        prefill: {
          name: orderData.patientDetails.name,
          contact: orderData.patientDetails.phone,
          email: orderData.patientDetails.email,
        },
        theme: {
          color: "#0f766e",
        },
        modal: {
          ondismiss: () => {
            setErrorMsg("Payment checkout closed. Appointment marked as Unpaid.");
            setLoading(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();

    } catch (error) {
      console.error("Booking error:", error);
      const backendMessage = error.response?.data?.message;
      setErrorMsg(backendMessage || "Something went wrong. Please try again.");
      
      if (error.response?.data?.forceLogout || error.response?.status === 401) {
        localStorage.removeItem("patientToken");
        localStorage.removeItem("patientUser");
        window.dispatchEvent(new Event("storage"));
        setTimeout(() => {
          navigate(loginPath);
        }, 3000);
      }
      setLoading(false);
    }
  };

  return {
    formData,
    isLoggedIn,
    loading,
    successMsg,
    errorMsg,
    handleChange,
    handleSubmit,
    getDepartmentWhatsAppLink,
  };
}
