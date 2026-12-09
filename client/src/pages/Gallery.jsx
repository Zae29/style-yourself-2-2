import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { assetUrl, errorMessage } from "../lib/api.js";
import { Alert, EmptyState, PageLoader, PageTitle } from "../components/ui.jsx";

export default function Gallery() {
  const [posts, setPosts] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/gallery").then(({ data }) => setPosts(data)).catch((e) => setError(errorMessage(e)));
  }, []);
  return (
    <div className="container-page py-10">
      <PageTitle title="Gallery" subtitle="Looks our customers previewed and chose to share." />
      <Alert>{error}</Alert>
      {!posts && !error && <PageLoader />}
      {posts?.length === 0 && <EmptyState>Nothing shared yet. Try a style and share your preview.</EmptyState>}
      <div className="columns-2 gap-4 md:columns-3 lg:columns-4">
        {posts?.map((p) => (
          <Link key={p.id} to={`/gallery/${p.id}`} className="mb-4 block break-inside-avoid overflow-hidden rounded-2xl bg-white shadow-sm">
            <img src={assetUrl(p.image)} alt={p.caption || "Shared preview"} loading="lazy" className="w-full" />
            <div className="p-3 text-sm">
              <p className="font-medium">{p.hairstyle?.name}</p>
              <p className="text-gray-500">by {p.userName}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function GalleryPost() {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    api.get(`/gallery/${id}`).then(({ data }) => setPost(data)).catch((e) => setError(errorMessage(e)));
  }, [id]);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: "My Style Yourself preview", url });
      } catch {
        /* user closed the share sheet */
      }
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    }
  };

  if (error) return <div className="container-page py-10"><Alert>{error}</Alert></div>;
  if (!post) return <PageLoader />;
  return (
    <div className="container-page max-w-xl py-10">
      <Link to="/gallery" className="text-sm text-gray-600 hover:text-black">← Gallery</Link>
      <img src={assetUrl(post.image)} alt={post.caption} className="mt-4 w-full rounded-2xl" />
      <p className="mt-4 text-lg font-semibold">{post.caption}</p>
      <p className="text-sm text-gray-500">Shared by {post.userName} · {new Date(post.createdAt).toLocaleDateString()}</p>
      <div className="mt-6 flex gap-2">
        <button className="btn-outline" onClick={share}>{copied ? "Link copied" : "Share"}</button>
        {post.hairstyle && <Link to={`/styles/${post.hairstyle.id}`} className="btn-primary">Try this style</Link>}
      </div>
    </div>
  );
}
