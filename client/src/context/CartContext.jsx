import { createContext, useContext, useEffect, useMemo, useState } from "react";

const CartContext = createContext(null);
const KEY = "sy_cart";

const load = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

export function CartProvider({ children }) {
  const [items, setItems] = useState(load);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items));
  }, [items]);

  const value = useMemo(() => {
    const add = (product, quantity = 1) =>
      setItems((cur) => {
        const found = cur.find((i) => i.productId === product.id);
        if (found) return cur.map((i) => (i.productId === product.id ? { ...i, quantity: Math.min(20, i.quantity + quantity) } : i));
        return [...cur, { productId: product.id, name: product.name, priceCents: product.priceCents, image: product.image, quantity }];
      });
    const setQuantity = (productId, quantity) =>
      setItems((cur) => (quantity <= 0 ? cur.filter((i) => i.productId !== productId) : cur.map((i) => (i.productId === productId ? { ...i, quantity: Math.min(20, quantity) } : i))));
    const clear = () => setItems([]);
    const count = items.reduce((s, i) => s + i.quantity, 0);
    const subtotal = items.reduce((s, i) => s + i.quantity * i.priceCents, 0);
    return { items, add, setQuantity, clear, count, subtotal };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
