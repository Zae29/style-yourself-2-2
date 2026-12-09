import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../lib/api.js";
import { Alert, EmptyState, PageLoader, PageTitle, Photo, Stars } from "../components/ui.jsx";

export default function Stylists() {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/stylists").then(({ data }) => setList(data)).catch((e) => setError(errorMessage(e)));
  }, []);

  return (
    <div className="container-page py-10">
      <PageTitle title="Our stylists" subtitle="Choose who you want in the chair." />
      <Alert>{error}</Alert>
      {!list && !error && <PageLoader />}
      {list?.length === 0 && <EmptyState>No stylists listed yet.</EmptyState>}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list?.map((s) => (
          <div key={s.id} className="card overflow-hidden">
            <Photo src={s.image} alt={s.name} className="aspect-[4/3] w-full" />
            <div className="p-5">
              <h3 className="text-lg font-semibold">{s.name}</h3>
              <div className="mt-1 text-sm text-gray-600">
                {s.ratingCount > 0 ? <><Stars value={s.ratingAvg} size="text-sm" /> ({s.ratingCount})</> : "New"}
              </div>
              <p className="mt-2 line-clamp-2 text-sm text-gray-700">{s.bio}</p>
              <div className="mt-4 flex gap-2">
                <Link to={`/stylists/${s.id}`} className="btn-outline">Profile</Link>
                <Link to={`/book?stylist=${s.id}`} className="btn-primary">Book</Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
