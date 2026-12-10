import { createHmac } from "node:crypto";
import { getDatabase } from "@netlify/database";

const db = getDatabase();
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
const phoneHash = (phone, pepper) => createHmac("sha256", pepper)
  .update(String(phone).replace(/\D/g, ""))
  .digest("hex");

export default async (request) => {
  if (request.method !== "POST") return json({ message: "Method not allowed." }, 405);
  const pepper = process.env.TASKNURU_PHONE_PEPPER;
  if (!pepper || pepper.length < 32) return json({ message: "Tracking is not configured yet." }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ message: "Enter a valid order reference and phone number." }, 400); }
  const reference = String(body.reference || "").trim().toUpperCase();
  const phone = String(body.phone || "").trim();
  if (!/^TN-[A-Z0-9-]{4,36}$/.test(reference) || phone.replace(/\D/g, "").length < 7) {
    return json({ message: "Enter a valid order reference and phone number." }, 400);
  }
  try {
    const hash = phoneHash(phone, pepper);
    const rows = await db.sql`
      SELECT reference, service, status, payment_status, created_at
      FROM tasknuru_tracking_orders
      WHERE reference = ${reference} AND phone_hash = ${hash}
      LIMIT 1
    `;
    if (!rows.length) return json({ message: "No matching order was found. Check the reference and phone number." }, 404);
    const history = await db.sql`
      SELECT action, from_status, to_status, created_at
      FROM tasknuru_tracking_history
      WHERE order_reference = ${reference}
      ORDER BY created_at ASC
      LIMIT 50
    `;
    return json({ order: rows[0], history });
  } catch (error) {
    console.error("TaskNuru tracking lookup failed:", error);
    return json({ message: "Tracking is temporarily unavailable. Please try again later." }, 500);
  }
};
