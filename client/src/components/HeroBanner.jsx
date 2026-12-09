import { Link } from "react-router-dom";
import { TAGLINE } from "../lib/format.js";

export default function HeroBanner() {
  return (
    <section className="bg-gradient-to-b from-gray-950 to-gray-900 text-white">
      <div className="container-page py-20 text-center sm:py-28">
        <p className="animate-fade-up text-sm font-semibold uppercase tracking-widest text-brand-light">Style Yourself</p>
        <h1 className="animate-fade-up mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl" style={{ animationDelay: "120ms" }}>
          {TAGLINE}
        </h1>
        <p className="animate-fade-up mx-auto mt-6 max-w-xl text-lg text-gray-300" style={{ animationDelay: "240ms" }}>
          Upload a photo, preview a cut on yourself with your own hair texture, then book the stylist who does it best.
        </p>
        <div className="animate-fade-up mt-8 flex flex-wrap justify-center gap-3" style={{ animationDelay: "360ms" }}>
          <Link to="/styles" className="btn bg-white text-black hover:bg-gray-200">Try on a style</Link>
          <Link to="/stylists" className="btn border border-gray-600 text-white hover:border-white">Book an appointment</Link>
        </div>
      </div>
    </section>
  );
}
