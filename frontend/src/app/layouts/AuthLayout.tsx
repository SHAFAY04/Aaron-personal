import { Outlet } from "react-router-dom";
import { Suspense } from "react";
import { ErrorBoundary, Loader } from "@/components/common";

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-ash-50">
      {/* <Suspense fallback={<Loader />}> */}
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      {/* </Suspense> */}
    </div>
  );
}
