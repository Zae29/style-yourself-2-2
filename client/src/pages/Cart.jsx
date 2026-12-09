import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { errorMessage } from "../lib/api.js";
import { money } from "../lib/format.js";
import { useCart } from "../context/CartContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { Alert, EmptyState, PageTitle, Photo } from "../components/ui.jsx";

export default function Cart() {
  const { items, setQuantity, subtotal } = useCart();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const checkout = async () => {
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post("/checkout", { items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })) });
      window.location.assign(data.url); // Stripe-hosted checkout page
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <div className="container-page max-w-3xl py-10">
      <PageTitle title="Your cart" />
      {params.get("canceled") && <div className="mb-4"><Alert tone="info">Checkout was canceled. Your cart is still here.</Alert></div>}
      {items.length === 0 ? (
        <EmptyState>Your cart is empty. <Link to="/shop" className="underline">Visit the shop</Link></EmptyState>
      ) : (
        <div className="card divide-y divide-gray-200">
          {items.map((i) => (
            <div key={i.productId} className="flex items-center gap-4 p-4">
              <Photo src={i.image} alt={i.name} className="h-16 w-16 rounded-lg text-base" />
              <div className="flex-1">
                <p className="font-medium">{i.name}</p>
                <p className="text-sm text-gray-600">{money(i.priceCents)}</p>
              </div>
              <div className="flex items-center gap-2">
                <button className="btn-outline px-3 py-1" onClick={() => setQuantity(i.productId, i.quantity - 1)} aria-label={`Remove one ${i.name}`}>−</button>
                <span className="w-6 text-center">{i.quantity}</span>
                <button className="btn-outline px-3 py-1" onClick={() => setQuantity(i.productId, i.quantity + 1)} aria-label={`Add one ${i.name}`}>+</button>
              </div>
            </div>
          ))}
          <div className="space-y-3 p-4">
            <div className="flex justify-between text-lg font-semibold"><span>Subtotal</span><span>{money(subtotal)}</span></div>
            <p className="text-xs text-gray-500">Final prices and stock are checked again at checkout. Payment is handled by Stripe.</p>
            <Alert>{error}</Alert>
            {user ? (
              <button className="btn-accent w-full" onClick={checkout} disabled={busy}>{busy ? "Opening checkout..." : "Checkout"}</button>
            ) : (
              <Link to="/login" state={{ from: "/cart" }} className="btn-primary w-full">Log in to check out</Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
