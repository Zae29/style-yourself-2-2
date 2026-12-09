import { Router } from "express";
import { z } from "zod";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import { env } from "../config/env.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { getStripe } from "../services/stripe.js";
import { badRequest, HttpError, notFound } from "../utils/httpError.js";

const router = Router();

/** Mark an order paid once and reduce stock. Safe to call more than once. */
export async function fulfillOrder(sessionId) {
  const order = await Order.findOneAndUpdate(
    { stripeSessionId: sessionId, status: "pending" },
    { status: "paid", paidAt: new Date() },
    { new: true }
  );
  if (!order) return null;
  for (const item of order.items) {
    const r = await Product.updateOne({ _id: item.product, stock: { $gte: item.quantity } }, { $inc: { stock: -item.quantity } });
    if (r.modifiedCount === 0) console.warn(`[orders] stock ran out for ${item.name} on order ${order._id}`);
  }
  return order;
}

const schema = z.object({
  items: z
    .array(z.object({ productId: z.string().min(1), quantity: z.coerce.number().int().min(1).max(20) }))
    .min(1, "Your cart is empty")
    .max(50),
});

router.post("/", requireAuth, validate(schema), async (req, res) => {
  const stripe = getStripe();
  if (!stripe) throw new HttpError(503, "Payments are not configured on the server yet");

  // Prices always come from the database, never from the browser.
  const ids = [...new Set(req.body.items.map((i) => i.productId))];
  const products = await Product.find({ _id: { $in: ids }, active: true });
  const byId = new Map(products.map((p) => [String(p._id), p]));
  const qty = new Map();
  for (const i of req.body.items) qty.set(i.productId, (qty.get(i.productId) || 0) + i.quantity);

  const items = [];
  for (const [id, quantity] of qty) {
    const p = byId.get(id);
    if (!p) throw notFound("A product in your cart is no longer available");
    if (p.stock < quantity) throw badRequest(`Only ${p.stock} of "${p.name}" left in stock`);
    items.push({ product: p._id, name: p.name, unitAmount: p.priceCents, quantity });
  }
  const amountTotal = items.reduce((s, i) => s + i.unitAmount * i.quantity, 0);

  const order = await Order.create({ user: req.user._id, items, amountTotal, currency: env.currency });
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: req.user.email,
    client_reference_id: String(order._id),
    metadata: { orderId: String(order._id) },
    line_items: items.map((i) => ({
      quantity: i.quantity,
      price_data: { currency: env.currency, unit_amount: i.unitAmount, product_data: { name: i.name } },
    })),
    success_url: `${env.clientUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.clientUrl}/cart?canceled=1`,
  });
  order.stripeSessionId = session.id;
  await order.save();
  res.status(201).json({ url: session.url, orderId: String(order._id) });
});

// Used by the success page. Also confirms payment directly with Stripe in case the webhook is delayed.
router.get("/session/:sessionId", requireAuth, async (req, res) => {
  let order = await Order.findOne({ stripeSessionId: req.params.sessionId, user: req.user._id });
  if (!order) throw notFound("Order not found");
  const stripe = getStripe();
  if (order.status === "pending" && stripe) {
    const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
    if (session.payment_status === "paid") order = (await fulfillOrder(session.id)) || (await Order.findById(order._id));
  }
  res.json(order);
});

router.get("/orders/mine", requireAuth, async (req, res) => {
  res.json(await Order.find({ user: req.user._id, status: { $ne: "expired" } }).sort({ createdAt: -1 }).limit(50));
});

router.get("/orders", requireAuth, requireAdmin, async (_req, res) => {
  res.json(await Order.find().sort({ createdAt: -1 }).limit(200).populate("user", "name email"));
});

export default router;
