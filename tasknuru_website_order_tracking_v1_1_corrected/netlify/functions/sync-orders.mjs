import { createHmac, timingSafeEqual } from "node:crypto";
import { getDatabase } from "@netlify/database";

const db = getDatabase();
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
const phoneHash = (phone, pepper) => createHmac("sha256", pepper)
  .update(String(phone).replace(/\D/g, ""))
  .digest("hex");

function safeTokenMatch(provided, expected) {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async (request) => {
  if (request.method !== "POST") return json({ message: "Method not allowed." }, 405);
  const token = request.headers.get("x-tasknuru-sync-token") || "";
  if (!safeTokenMatch(token, process.env.TASKNURU_SYNC_TOKEN || "")) {
    return json({ message: "Unauthorized." }, 401);
  }
  const pepper = process.env.TASKNURU_PHONE_PEPPER;
  if (!pepper || pepper.length < 32) return json({ message: "Server security configuration is incomplete." }, 500);

  let body;
  try { body = await request.json(); } catch { return json({ message: "Invalid JSON." }, 400); }
  if (!Array.isArray(body.orders) || !Array.isArray(body.history)) {
    return json({ message: "Expected orders and history arrays." }, 400);
  }
  if (body.orders.length > 1000 || body.history.length > 5000) {
    return json({ message: "Batch is too large." }, 413);
  }

  try {
    for (const o of body.orders) {
      if (!o.reference || !o.phone || !o.service || !o.status || !o.payment_status || !o.created_at) continue;
      await db.sql`
        INSERT INTO tasknuru_tracking_orders
          (reference, phone_hash, service, status, payment_status, created_at, updated_at)
        VALUES
          (${String(o.reference).slice(0, 40)}, ${phoneHash(o.phone, pepper)},
           ${String(o.service).slice(0, 100)}, ${String(o.status).slice(0, 40)},
           ${String(o.payment_status).slice(0, 40)}, ${String(o.created_at).slice(0, 50)}, NOW())
        ON CONFLICT (reference) DO UPDATE SET
          phone_hash = EXCLUDED.phone_hash,
          service = EXCLUDED.service,
          status = EXCLUDED.status,
          payment_status = EXCLUDED.payment_status,
          created_at = EXCLUDED.created_at,
          updated_at = NOW()
      `;
    }
    for (const h of body.history) {
      if (!h.event_id || !h.order_reference || !h.action || !h.created_at) continue;
      await db.sql`
        INSERT INTO tasknuru_tracking_history
          (event_id, order_reference, action, from_status, to_status, created_at)
        VALUES
          (${String(h.event_id).slice(0, 80)}, ${String(h.order_reference).slice(0, 40)},
           ${String(h.action).slice(0, 60)}, ${h.from_status ? String(h.from_status).slice(0, 40) : null},
           ${h.to_status ? String(h.to_status).slice(0, 40) : null}, ${String(h.created_at).slice(0, 50)})
        ON CONFLICT (event_id) DO UPDATE SET
          action = EXCLUDED.action,
          from_status = EXCLUDED.from_status,
          to_status = EXCLUDED.to_status,
          created_at = EXCLUDED.created_at
      `;
    }
    return json({ ok: true, synced_orders: body.orders.length, synced_history: body.history.length });
  } catch (error) {
    console.error("TaskNuru order sync failed:", error);
    return json({ message: "Sync failed. Check the Netlify function logs." }, 500);
  }
};
