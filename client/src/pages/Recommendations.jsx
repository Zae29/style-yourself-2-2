import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../lib/api.js";
import StyleCard from "../components/StyleCard.jsx";
import TodayLook from "../components/TodayLook.jsx";
import { Alert, EmptyState, PageLoader, PageTitle } from "../components/ui.jsx";

export default function Recommendations() {
  const [data, setData] = useState(null);
  const [likes, setLikes] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/recommendations").then(({ data }) => setData(data)).catch((e) => setError(errorMessage(e)));
    api.get("/discover/likes").then(({ data }) => setLikes(data)).catch(() => {});
  }, []);

  if (error) return <div className="container-page py-10"><Alert>{error}</Alert></div>;
  if (!data) return <PageLoader />;
  return (
    <div className="container-page space-y-12 py-10">
      <TodayLook />

      <section>
        <PageTitle
          title="Picked for you"
          subtitle={`Matched to your ${data.hairTexture.toLowerCase()} hair${data.faceShape ? `, ${data.faceShape.toLowerCase()} face shape` : ""}${data.learnedFrom ? `, and ${data.learnedFrom} styles you've swiped, saved or tried` : ""}.`}
        >
          <div className="flex gap-2">
            <Link to="/discover" className="btn-primary">Swipe more</Link>
            <Link to="/profile" className="btn-outline">Edit hair profile</Link>
          </div>
        </PageTitle>
        {data.learnedFrom === 0 && (
          <div className="mb-6"><Alert tone="info">These picks use your hair profile only. <Link to="/discover" className="underline">Swipe a few styles</Link> and they will start matching your taste.</Alert></div>
        )}
        {!data.faceShape && (
          <div className="mb-6"><Alert tone="info">Add your face shape in your profile for better matches.</Alert></div>
        )}
        {data.recommendations.length === 0 && <EmptyState>No matches yet. Check back as we add styles.</EmptyState>}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {data.recommendations.map((s) => (
            <StyleCard key={s.id} style={s}>
              {s.reasons.length > 0 && (
                <ul className="mt-2 space-y-0.5 text-xs text-gray-600">{s.reasons.map((r) => <li key={r}>✓ {r}</li>)}</ul>
              )}
            </StyleCard>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-bold">Your likes</h2>
        {likes.length === 0 ? (
          <EmptyState>Styles you swipe right on show up here. <Link to="/discover" className="underline">Start swiping</Link></EmptyState>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
            {likes.map((s) => <StyleCard key={s.id} style={s} />)}
          </div>
        )}
      </section>
    </div>
  );
}
