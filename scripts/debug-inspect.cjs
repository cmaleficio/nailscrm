const Database = require("better-sqlite3");
const db = new Database("dev.db", { readonly: true });
const rows = db
  .prepare(
    "SELECT strftime('%Y-%m', start_time, 'unixepoch', '-4 hours') AS month, COUNT(*) c, SUM(status = 'completed') completed, SUM(status = 'pending') pending FROM appointments GROUP BY month ORDER BY month"
  )
  .all();
console.log("BY MONTH:", JSON.stringify(rows, null, 1));
const orphan = db
  .prepare(
    "SELECT p.id, p.user_id, p.service_name, p.service_price, p.completion_date, u.name AS client FROM service_purchases p JOIN users u ON u.id = p.user_id WHERE p.appointment_id IS NULL ORDER BY p.completion_date DESC LIMIT 30"
  )
  .all();
console.log("ORPHAN PURCHASES:", JSON.stringify(orphan, null, 1));
const monthsWithAppts = db
  .prepare("SELECT DISTINCT strftime('%Y-%m', start_time, 'unixepoch', '-4 hours') AS m FROM appointments ORDER BY m DESC LIMIT 15")
  .all();
console.log("LATEST APPT MONTHS:", JSON.stringify(monthsWithAppts));
