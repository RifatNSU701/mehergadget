import { formatBDT } from "@/lib/i18n";
import type { Order } from "@/types/store";

/**
 * Non-blocking server helper that notifies the store owner of new orders via
 * Telegram Bot API and/or an arbitrary webhook endpoint when configured.
 * Never throws or delays checkout if env vars are absent.
 */
export async function sendNewOrderAlert(order: Order): Promise<void> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  const webhookUrl = process.env.ORDER_WEBHOOK_URL?.trim();

  if (!botToken && !webhookUrl) {
    return;
  }

  const paymentLabel =
    order.payment_method === "cod"
      ? "Cash on Delivery"
      : `${(order.wallet_provider || "Mobile Wallet").toUpperCase()} Advance`;
  const totalLabel = formatBDT(order.grand_total, "en");
  const zoneLabel =
    order.delivery_zone === "dhaka" ? "Inside Dhaka" : "Outside Dhaka";

  const tasks: Array<Promise<unknown>> = [];

  if (botToken && chatId) {
    const messageLines = [
      `New MeherGadget Order: ${order.order_number}`,
      `Customer: ${order.customer_name}`,
      `Phone: ${order.customer_phone}`,
      `Zone: ${zoneLabel}`,
      `Payment: ${paymentLabel}`,
      `Total: ${totalLabel}`,
    ];

    tasks.push(
      fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: messageLines.join("\n"),
        }),
        signal: AbortSignal.timeout(4000),
      })
    );
  }

  if (webhookUrl) {
    tasks.push(
      fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "order.created",
          order_number: order.order_number,
          customer_name: order.customer_name,
          customer_phone: order.customer_phone,
          delivery_zone: order.delivery_zone,
          payment_method: order.payment_method,
          payment_status: order.payment_verification_status,
          grand_total: order.grand_total,
          due_on_delivery: order.due_on_delivery,
          created_at: order.created_at,
        }),
        signal: AbortSignal.timeout(4000),
      })
    );
  }

  try {
    await Promise.allSettled(tasks);
  } catch {
    // Non-blocking notification — ignore network failures
  }
}
