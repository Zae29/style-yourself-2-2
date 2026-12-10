import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";

const links = [
  ["/discover", "Discover"],
  ["/styles", "Styles"],
  ["/stylists", "Stylists"],
  ["/gallery", "Gallery"],
  ["/shop", "Shop"],
];

export default function Header() {
  const { user, isAdmin, logout } = useAuth();
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const nav = ({ isActive }) => `px-1 py-1 text-sm font-medium ${isActive ? "text-white" : "text-gray-300 hover:text-white"}`;

  const items = (
    <>
      {links.map(([to, label]) => (
        <NavLink key={to} to={to} className={nav} onClick={() => setOpen(false)}>{label}</NavLink>
      ))}
      {user && <NavLink to="/for-you" className={nav} onClick={() => setOpen(false)}>For you</NavLink>}
      {isAdmin && <NavLink to="/admin" className={nav} onClick={() => setOpen(false)}>Admin</NavLink>}
      <NavLink to="/cart" className={nav} onClick={() => setOpen(false)}>
        Cart{count > 0 && <span className="ml-1 rounded-full bg-brand-light px-1.5 text-xs text-black">{count}</span>}
      </NavLink>
      {user ? (
        <>
          <NavLink to="/profile" className={nav} onClick={() => setOpen(false)}>My account</NavLink>
          <button onClick={() => { logout(); setOpen(false); }} className="px-1 py-1 text-left text-sm font-medium text-gray-300 hover:text-white">Log out</button>
        </>
      ) : (
        <Link to="/login" onClick={() => setOpen(false)} className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-black hover:bg-gray-200">Log in</Link>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 bg-gray-950/95 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between">
        <Link to="/" className="text-lg font-bold tracking-tight text-white">
          Style <span className="text-brand-light">Yourself</span>
        </Link>
        <nav className="hidden items-center gap-5 md:flex">{items}</nav>
        <button className="text-white md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={open}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} /></svg>
        </button>
      </div>
      {open && <nav className="flex flex-col gap-3 border-t border-gray-800 px-6 py-4 md:hidden">{items}</nav>}
    </header>
  );
}
