/** "09:30" -> 570 */
export const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
export const fromMinutes = (n) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

/** All start times for a stylist on a date, in HH:mm. Returns [] when the stylist does not work that day. */
export function buildSlots(stylist, dateStr) {
  const day = new Date(`${dateStr}T12:00:00Z`).getUTCDay();
  if (!stylist.workingDays.includes(day)) return [];
  const start = toMinutes(stylist.workStart);
  const end = toMinutes(stylist.workEnd);
  const step = stylist.slotMinutes || 30;
  const out = [];
  for (let t = start; t + step <= end; t += step) out.push(fromMinutes(t));
  return out;
}

export const todayISO = () => new Date().toISOString().slice(0, 10);
