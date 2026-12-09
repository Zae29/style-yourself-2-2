export const money = (cents) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format((cents || 0) / 100);

export const prettyDate = (iso) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });

export const prettyTime = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
};

export const todayLocalISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const TEXTURES = ["Straight", "Wavy", "Curly", "Coily"];
export const FACE_SHAPES = ["Oval", "Round", "Square", "Heart", "Oblong", "Diamond"];
export const CATEGORIES = ["Kids", "Adults", "Men", "Women"];
export const TAGLINE = "Clean cuts. Consistent quality. Every time.";
