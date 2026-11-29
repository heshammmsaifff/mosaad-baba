import "server-only";

/**
 * Admin notifications for new orders. Fully optional: when the env vars are
 * missing, every function is a graceful no-op so the store keeps working.
 *
 * .env.local:
 *   RESEND_API_KEY=...        ← email provider key (https://resend.com)
 *   ADMIN_NOTIFY_EMAIL=...    ← inbox that receives "new order" alerts
 *   NOTIFY_FROM_EMAIL=...     ← verified sender (defaults to Resend onboarding)
 */

export type NewOrderNotification = {
  orderNumber: string;
  fullName: string;
  phone: string;
  city: string;
  address: string;
  total: number;
  currency: string;
  shippingFee: number;
  discount: number;
  b2g1Discount: number;
  items: { name: string; quantity: number; price: number; freeQty: number }[];
};

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function notifyAdminNewOrder(
  order: NewOrderNotification,
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.ADMIN_NOTIFY_EMAIL;
  if (!apiKey || !to) return; // not configured → no-op

  const rows = order.items
    .map(
      (i) =>
        `<tr><td style="padding:6px 12px;border-bottom:1px solid #eee">${esc(i.name)}</td><td style="padding:6px 12px;border-bottom:1px solid #eee">×${i.quantity}${i.freeQty ? ` (${i.freeQty} free)` : ""}</td><td style="padding:6px 12px;border-bottom:1px solid #eee">${i.price} ${order.currency}</td></tr>`,
    )
    .join("");

  const html = `
    <div style="font-family:sans-serif;max-width:560px">
      <h2 style="color:#C85A32">🛒 New order #${esc(order.orderNumber)}</h2>
      <p><strong>Customer:</strong> ${esc(order.fullName)}<br/>
         <strong>Phone:</strong> ${esc(order.phone)}<br/>
         <strong>City:</strong> ${esc(order.city)}<br/>
         <strong>Address:</strong> ${esc(order.address)}</p>
      <table style="border-collapse:collapse;width:100%">${rows}</table>
      <p style="margin-top:12px">
        Shipping: ${order.shippingFee} ${order.currency}<br/>
        ${order.b2g1Discount > 0 ? `Buy 2 Get 1 offer: -${order.b2g1Discount} ${order.currency}<br/>` : ""}
        ${order.discount > 0 ? `Discount: -${order.discount} ${order.currency}<br/>` : ""}
        <strong style="color:#1F4E5B;font-size:16px">Total: ${order.total} ${order.currency}</strong>
      </p>
    </div>`;

  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.NOTIFY_FROM_EMAIL || "Mosaad Baba <onboarding@resend.dev>",
        to: [to],
        subject: `New order #${order.orderNumber} — ${order.fullName} (${order.total} ${order.currency})`,
        html,
      }),
    });
  } catch {
    // Never let a notification failure break checkout.
  }
}
