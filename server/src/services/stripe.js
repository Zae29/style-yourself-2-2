import Stripe from "stripe";
import { env } from "../config/env.js";

let client = null;

export function getStripe() {
  if (!env.stripeSecretKey || env.stripeSecretKey.includes("replace_me")) return null;
  if (!client) client = new Stripe(env.stripeSecretKey);
  return client;
}
