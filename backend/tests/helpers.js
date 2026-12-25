// Test helpers: replace the MySQL pool and notification senders with
// in-memory fakes BEFORE the app modules are loaded (no MySQL needed).
const path = require("path");

const stubModule = (relativePath, exports) => {
  const resolved = require.resolve(path.join(__dirname, "..", relativePath));
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports };
};

const createFakeDb = () => {
  const state = { appointments: [], queries: [] };

  const handle = async (sql, params = []) => {
    state.queries.push({ sql, params });
    const s = sql.replace(/\s+/g, " ").trim();

    if (s.startsWith("SELECT * FROM appointments WHERE id = ? AND user_id = ?")) {
      const [id, userId] = params;
      return [state.appointments.filter((a) => a.id === Number(id) && a.user_id === userId).map((a) => ({ ...a }))];
    }
    if (s.startsWith("UPDATE appointments SET razorpay_order_id = ?, consultation_fee = ? WHERE id = ?")) {
      const [orderId, fee, id] = params;
      const appt = state.appointments.find((a) => a.id === Number(id));
      if (appt) Object.assign(appt, { razorpay_order_id: orderId, consultation_fee: fee });
      return [{ affectedRows: appt ? 1 : 0 }];
    }
    if (s.startsWith("UPDATE appointments SET payment_status = 'Paid'")) {
      const [paymentId, signature, id, userId, orderId] = params;
      const appt = state.appointments.find(
        (a) => a.id === Number(id) && a.user_id === userId && a.razorpay_order_id === orderId && a.payment_status !== "Paid"
      );
      if (appt) {
        Object.assign(appt, {
          payment_status: "Paid",
          status: "Confirmed",
          razorpay_payment_id: paymentId,
          razorpay_signature: signature,
        });
      }
      return [{ affectedRows: appt ? 1 : 0 }];
    }
    if (s.startsWith("INSERT INTO appointments")) {
      const columns = s.match(/\(([^)]+)\) VALUES/)[1].split(",").map((c) => c.trim());
      const appt = { id: state.appointments.length + 1, user_id: null, status: "Pending", payment_status: "Unpaid" };
      columns.forEach((column, i) => (appt[column] = params[i]));
      state.appointments.push(appt);
      return [{ insertId: appt.id }];
    }
    throw new Error(`Fake DB: unexpected query: ${s}`);
  };

  const db = {
    promise: () => ({ query: handle }),
    query: (sql, params, cb) => {
      const callback = typeof params === "function" ? params : cb;
      handle(sql, typeof params === "function" ? [] : params).then(
        ([rows]) => callback(null, rows),
        (err) => callback(err)
      );
    },
  };

  return { db, state };
};

module.exports = { stubModule, createFakeDb };
