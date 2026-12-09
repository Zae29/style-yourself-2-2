import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { errorMessage } from "../lib/api.js";
import { money } from "../lib/format.js";
import { useCart } from "../context/CartContext.jsx";
import { Alert, PageLoader } from "../components/ui.jsx";

export default function CheckoutSuccess() {
  const [params] = useSearchParams();
  const { clear } = useCart();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const sessionId = params.get("session_id");

  useEffect(() => {
    if (!sessionId) return setError("Missing checkout session.");
    api
      .get(`/checkout/session/${sessionId}`)
      .then(({ data }) => {
        setOrder(data);
        if (data.status === "paid") clear();
      })
      .catch((e) => setError(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  if (error) return <div className="container-page py-16"><Alert>{error}</Alert></div>;
  if (!order) return <PageLoader />;
  return (
    <div className="container-page max-w-xl py-16 text-center">
      <h1 className="text-3xl font-bold">{order.status === "paid" ? "Thank you, your order is confirmed" : "Payment is processing"}</h1>
      <p className="mt-3 text-gray-600">
        {order.status === "paid" ? `We charged ${money(order.amountTotal)}. A receipt is on its way from Stripe.` : "We will update your order as soon as Stripe confirms the payment."}
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link to="/profile" className="btn-outline">My orders</Link>
        <Link to="/shop" className="btn-primary">Keep shopping</Link>
      </div>
    </div>
  );
}
