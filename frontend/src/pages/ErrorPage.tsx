import { useRouteError } from "react-router-dom";
import { Link } from "react-router-dom";
import {Button }from "@/components/ui";

export default function ErrorPage() {
  const error = useRouteError() as any;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-ash-50 px-4">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-red-600 mb-4">Error</h1>
        <p className="text-2xl font-semibold text-ash-700 mb-4">Something went wrong</p>
        {error?.message && (
          <p className="text-ash-600 mb-8 max-w-md font-mono text-sm">{error.message}</p>
        )}
        <div className="flex gap-4 justify-center">
          <Link
            to="/"
            className="inline-block px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition"
          >
            Go Home
          </Link>
          <Button
            onClick={() => window.location.reload()}
            variant="secondary"
          >
            Reload Page
          </Button>
        </div>
      </div>
    </div>
  );
}
