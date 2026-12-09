import { env } from "../config/env.js";
import Order from "../models/Order.js";
import { getStripe } from "../services/stripe.js";
import { fulfillOrder } from "./checkout.js";

// Mounted with express.raw() in app.js: Stripe signs the raw request body.
export async function stripeWebhook(req, res) {
  const stripe = getStripe();
  if (!stripe || !env.stripeWebhookSecret) return res.status(503).send("Stripe is not configured");

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers["stripe-signature"], env.stripeWebhookSecret);
  } catch (err) {
    return res.status(400).send(`Webhook signature check failed: ${err.message}`);
  }

  const session = event.data.object;
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      if (session.payment_status === "paid") await fulfillOrder(session.id);
      break;
    case "checkout.session.expired":
      await Order.updateOne({ stripeSessionId: session.id, status: "pending" }, { status: "expired" });
      break;
    case "checkout.session.async_payment_failed":
      await Order.updateOne({ stripeSessionId: session.id, status: "pending" }, { status: "failed" });
      break;
    default:
      break;
  }
  res.json({ received: true });
}
