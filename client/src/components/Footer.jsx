import { Link } from "react-router-dom";
import { TAGLINE } from "../lib/format.js";

export default function Footer() {
  return (
    <footer className="mt-20 bg-gray-950 text-gray-400">
      <div className="container-page flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-lg font-semibold text-white">{TAGLINE}</p>
          <p className="mt-1 text-sm">© {new Date().getFullYear()} Style Yourself</p>
        </div>
        <nav className="flex flex-wrap gap-4 text-sm">
          <Link to="/styles" className="hover:text-white">Styles</Link>
          <Link to="/stylists" className="hover:text-white">Book</Link>
          <Link to="/shop" className="hover:text-white">Shop</Link>
          <Link to="/privacy" className="hover:text-white">Privacy</Link>
        </nav>
      </div>
    </footer>
  );
}
