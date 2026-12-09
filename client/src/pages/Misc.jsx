import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <div className="container-page py-24 text-center">
      <h1 className="text-4xl font-bold">Page not found</h1>
      <p className="mt-2 text-gray-600">That page does not exist or has moved.</p>
      <Link to="/" className="btn-primary mt-6">Go home</Link>
    </div>
  );
}

export function Privacy() {
  return (
    <div className="container-page max-w-2xl py-12">
      <h1 className="text-3xl font-bold">Privacy</h1>
      <div className="mt-6 space-y-4 text-gray-700">
        <p>Photos you upload for a preview are sent to our AI providers (Replicate and, as a backup, Stability AI) to create the preview. We keep the original photo for 24 hours so repeat previews are faster, then it is deleted automatically.</p>
        <p>Generated previews are saved to your account so you can see them later. They are only public if you choose to share one to the gallery and a moderator approves it.</p>
        <p>Payments are processed by Stripe. We never see or store your card number.</p>
        <p>We store your name, email, hair texture and face shape to run your account and recommendations.</p>
      </div>
    </div>
  );
}
