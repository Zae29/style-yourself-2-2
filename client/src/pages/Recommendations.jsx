import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../lib/api.js";
import StyleCard from "../components/StyleCard.jsx";
import { Alert, EmptyState, PageLoader, PageTitle } from "../components/ui.jsx";

export default function Recommendations() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/recommendations").then(({ data }) => setData(data)).catch((e) => setError(errorMessage(e)));
  }, []);

  if (error) return <div className="container-page py-10"><Alert>{error}</Alert></div>;
  if (!data) return <PageLoader />;
  return (
    <div className="container-page py-10">
      <PageTitle
        title="Picked for you"
        subtitle={`Based on your ${data.hairTexture.toLowerCase()} hair${data.faceShape ? `, ${data.faceShape.toLowerCase()} face shape` : ""}, saved styles and ratings.`}
      >
        <Link to="/profile" className="btn-outline">Edit hair profile</Link>
      </PageTitle>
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
    </div>
  );
}
