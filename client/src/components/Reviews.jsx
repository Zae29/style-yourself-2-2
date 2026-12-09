import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { Alert, Stars } from "./ui.jsx";

/** Reviews for a hairstyle or a stylist: pass `target` = { hairstyle: id } or { stylist: id }. */
export default function Reviews({ target, onChange }) {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [field, id] = Object.entries(target)[0];

  const load = () => api.get(`/reviews?${field}=${id}`).then(({ data }) => setList(data)).catch(() => {});
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [field, id]);

  const mine = user && list.find((r) => r.userId === user.id);
  useEffect(() => {
    if (mine) {
      setRating(mine.rating);
      setComment(mine.comment);
    }
  }, [mine?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.post("/reviews", { [field]: id, rating, comment });
      await load();
      onChange?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    await api.delete(`/reviews/${mine.id}`);
    setComment("");
    setRating(5);
    await load();
    onChange?.();
  };

  return (
    <section>
      <h2 className="text-xl font-semibold">Reviews</h2>
      {user ? (
        <form onSubmit={submit} className="card mt-4 space-y-3 p-4">
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} onClick={() => setRating(n)} className={`text-2xl ${n <= rating ? "text-amber-500" : "text-gray-300"}`} aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-checked={n === rating} role="radio">★</button>
            ))}
          </div>
          <textarea className="input" rows={3} maxLength={1000} placeholder="How did it turn out?" value={comment} onChange={(e) => setComment(e.target.value)} />
          <Alert>{error}</Alert>
          <div className="flex gap-2">
            <button className="btn-primary" disabled={saving}>{mine ? "Update review" : "Post review"}</button>
            {mine && <button type="button" className="btn-outline" onClick={remove}>Delete</button>}
          </div>
        </form>
      ) : (
        <p className="mt-2 text-sm text-gray-600"><Link to="/login" className="underline">Log in</Link> to leave a review.</p>
      )}
      <ul className="mt-6 divide-y divide-gray-200">
        {list.length === 0 && <li className="py-3 text-sm text-gray-500">No reviews yet.</li>}
        {list.map((r) => (
          <li key={r.id} className="py-4">
            <div className="flex items-center gap-2 text-sm">
              <Stars value={r.rating} size="text-sm" />
              <span className="font-medium">{r.userName}</span>
              <span className="text-gray-400">{new Date(r.createdAt).toLocaleDateString()}</span>
            </div>
            {r.comment && <p className="mt-1 text-gray-700">{r.comment}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
