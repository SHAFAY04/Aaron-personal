import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-ash-50 px-4">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-ash-950 mb-4">404</h1>
        <p className="text-2xl font-semibold text-ash-700 mb-4">Page Not Found</p>
        <p className="text-ash-600 mb-8 max-w-md">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <Link
          to="/"
          className="inline-block px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition"
        >
          Go Home
        </Link>
      </div>
    </div>
  );
}
