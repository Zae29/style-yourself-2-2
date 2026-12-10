import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import Styles from "./pages/Styles.jsx";
import StyleDetails from "./pages/StyleDetails.jsx";
import Stylists from "./pages/Stylists.jsx";
import StylistProfile from "./pages/StylistProfile.jsx";
import Booking from "./pages/Booking.jsx";
import Shop from "./pages/Shop.jsx";
import Cart from "./pages/Cart.jsx";
import CheckoutSuccess from "./pages/CheckoutSuccess.jsx";
import Gallery, { GalleryPost } from "./pages/Gallery.jsx";
import Recommendations from "./pages/Recommendations.jsx";
import Discover from "./pages/Discover.jsx";
import Login, { Register } from "./pages/Login.jsx";
import Profile from "./pages/Profile.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import { NotFound, Privacy } from "./pages/Misc.jsx";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const auth = (el) => <ProtectedRoute>{el}</ProtectedRoute>;

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/styles" element={<Styles />} />
          <Route path="/styles/:id" element={<StyleDetails />} />
          <Route path="/stylists" element={<Stylists />} />
          <Route path="/stylists/:id" element={<StylistProfile />} />
          <Route path="/book" element={auth(<Booking />)} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout/success" element={auth(<CheckoutSuccess />)} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/gallery/:id" element={<GalleryPost />} />
          <Route path="/discover" element={auth(<Discover />)} />
          <Route path="/for-you" element={auth(<Recommendations />)} />
          <Route path="/profile" element={auth(<Profile />)} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/admin" element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
