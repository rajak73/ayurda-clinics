// Escape user-supplied text before interpolating it into HTML emails, so a
// name like `<img src=x onerror=...>` is shown as text instead of markup.
const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Return a copy of `params` with every string value HTML-escaped.
const escapeStringFields = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, typeof value === "string" ? escapeHtml(value) : value])
  );

module.exports = { escapeHtml, escapeStringFields };
