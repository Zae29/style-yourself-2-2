import { assetUrl } from "../lib/api.js";

export function Spinner({ className = "h-5 w-5" }) {
  return <span className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} role="status" aria-label="Loading" />;
}

export function PageLoader() {
  return (
    <div className="flex justify-center py-24 text-gray-500">
      <Spinner className="h-8 w-8" />
    </div>
  );
}

export function Alert({ children, tone = "error" }) {
  if (!children) return null;
  const tones = {
    error: "border-red-200 bg-red-50 text-red-800",
    success: "border-green-200 bg-green-50 text-green-800",
    info: "border-amber-200 bg-amber-50 text-amber-900",
  };
  return <div className={`rounded-lg border px-4 py-3 text-sm ${tones[tone]}`} role={tone === "error" ? "alert" : "status"}>{children}</div>;
}

export function PageTitle({ title, subtitle, children }) {
  return (
    <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-gray-600">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/** Shows an image, or a neutral placeholder with the item's initials when there is none. */
export function Photo({ src, alt, className = "" }) {
  const url = assetUrl(src);
  if (url) return <img src={url} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
  const initials = (alt || "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className={`flex items-center justify-center bg-gradient-to-br from-stone-200 to-stone-300 text-3xl font-bold text-stone-500 ${className}`} aria-label={alt} role="img">
      {initials}
    </div>
  );
}

export function Stars({ value = 0, size = "text-base" }) {
  const rounded = Math.round(value);
  return (
    <span className={`${size} text-amber-500`} aria-label={`${value} out of 5 stars`}>
      {"★".repeat(rounded)}
      <span className="text-gray-300">{"★".repeat(5 - rounded)}</span>
    </span>
  );
}

export function EmptyState({ children }) {
  return <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center text-gray-500">{children}</div>;
}
