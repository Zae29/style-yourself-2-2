import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../lib/api.js";
import ProductCard from "../components/ProductCard.jsx";
import { Alert, EmptyState, PageLoader, PageTitle } from "../components/ui.jsx";
import { useCart } from "../context/CartContext.jsx";

export default function Shop() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState("");
  const { count } = useCart();
  useEffect(() => {
    api.get("/products").then(({ data }) => setProducts(data)).catch((e) => setError(errorMessage(e)));
  }, []);
  return (
    <div className="container-page py-10">
      <PageTitle title="Shop" subtitle="The products our stylists use.">
        {count > 0 && <Link to="/cart" className="btn-primary">View cart ({count})</Link>}
      </PageTitle>
      <Alert>{error}</Alert>
      {!products && !error && <PageLoader />}
      {products?.length === 0 && <EmptyState>No products yet.</EmptyState>}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{products?.map((p) => <ProductCard key={p.id} product={p} />)}</div>
    </div>
  );
}
