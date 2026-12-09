import { useState } from "react";
import { Photo } from "./ui.jsx";
import { money } from "../lib/format.js";
import { useCart } from "../context/CartContext.jsx";

export default function ProductCard({ product }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const out = product.stock <= 0;
  return (
    <div className="card flex flex-col overflow-hidden">
      <Photo src={product.image} alt={product.name} className="aspect-square w-full" />
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-semibold">{product.name}</h3>
        <p className="mt-1 flex-1 text-sm text-gray-600">{product.description}</p>
        <div className="mt-4 flex items-center justify-between">
          <span className="font-semibold">{money(product.priceCents)}</span>
          <button
            className="btn-primary"
            disabled={out}
            onClick={() => {
              add(product);
              setAdded(true);
              setTimeout(() => setAdded(false), 1500);
            }}
          >
            {out ? "Sold out" : added ? "Added" : "Add to cart"}
          </button>
        </div>
      </div>
    </div>
  );
}
