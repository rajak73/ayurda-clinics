const mysql = require("mysql2");
require("dotenv").config();

// A connection pool (instead of a single connection) survives dropped
// connections: a broken connection is discarded and a fresh one is opened on
// the next query, so one network blip no longer breaks every request.
// The pool exposes the same `query(sql, params, cb)` and `.promise()` API the
// controllers already use.
const db = mysql.createPool({
  host: process.env.DB_HOST || process.env.MYSQLHOST || "localhost",
  port: parseInt(process.env.DB_PORT || process.env.MYSQLPORT || "3306", 10),
  user: process.env.DB_USER || process.env.MYSQLUSER || "root",
  password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || "",
  database: process.env.DB_NAME || process.env.MYSQLDATABASE || "ayurda_clinics",
  waitForConnections: true,
  connectionLimit: parseInt(process.env.DB_POOL_SIZE || "10", 10),
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
});

module.exports = db;
