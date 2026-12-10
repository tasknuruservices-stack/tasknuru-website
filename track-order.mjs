import { getDatabase } from "@netlify/database";
import { createHash, timingSafeEqual } from "node:crypto";

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
const digest = (value, pepper) => createHash("sha256").update(`${pepper}:${value}`).digest("hex");
const safeEqual = (a, b) => {
  const aa = Buffer.from(String(a)); const bb = Buffer.from(String(b));
  return aa.length === bb.length && timingSafeEqual(aa, bb);
};
export default async (request) => {
  if (request.method !== "GET") return json({ message: "Method not allowed." }, 405);
  const reference = (new URL(request.url).searchParams.get("reference") || "").trim();
  const phone = (new URL(request.url).searchParams.get("phone") || "").replace(/\D/g, "");
  const pepper = process.env.TASKNURU_PHONE_PEPPER;
  if (!pepper) return json({ message: "Tracking is not configured yet." }, 503);
  if (!reference || phone.length < 7 || phone.length > 15) return json({ message: "Enter a valid order reference and phone number." }, 400);
  try {
    const db = getDatabase();
    const rows = await db.sql`SELECT order_reference, phone_hash, service, status, payment_status, created_at FROM tasknuru_tracking_orders WHERE order_reference = ${reference} LIMIT 1`;
    const order = rows[0];
    if (!order || !safeEqual(order.phone_hash, digest(phone, pepper))) return json({ message: "We could not find an order matching those details." }, 404);
    const events = await db.sql`SELECT status, event_at FROM tasknuru_tracking_events WHERE order_reference = ${reference} ORDER BY event_at ASC LIMIT 30`;
    return json({ order: { reference: order.order_reference, service: order.service, status: order.status, paymentStatus: order.payment_status, createdAt: order.created_at }, history: events.map(e => ({ status: e.status, date: e.event_at })) });
  } catch (error) {
    console.error("Order tracking lookup failed", error);
    return json({ message: "Order tracking is temporarily unavailable. Please try again later." }, 500);
  }
};
