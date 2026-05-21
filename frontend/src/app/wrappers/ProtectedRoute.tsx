import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Loader } from "@/components/common";
import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants/routes";

/**
 * ProtectedRoute - Wrapper for routes that require authentication
 * 
 * Usage:
 * 1. Basic (just auth check):
 *    <ProtectedRoute />
 * 
 * 2. With role-based access (future):
 *    <ProtectedRoute allowedRoles={["admin", "manager"]} />
 * 
 * 3. Custom redirect on access denial:
 *    <ProtectedRoute allowedRoles={["admin"]} redirectTo="/access-denied" />
 */

interface ProtectedRouteProps {
  allowedRoles?: string[]; // Optional: specify allowed user roles (e.g., ["admin", "manager"])
  redirectTo?: string;     // Optional: custom redirect path if access denied
}

export function ProtectedRoute({
  allowedRoles = [],
  redirectTo = ROUTES.HOME
}: ProtectedRouteProps = {}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loader />;

  // Not authenticated - redirect to login
  if (!user) {
    return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />;
  }

  // ========================================
  // FUTURE: Role-Based Access Control (RBAC)
  // ========================================
  // When you implement roles & permissions:
  // 1. Add `roles?: string[]` to your User type
  // 2. Uncomment the code below
  // 3. Use in router: <ProtectedRoute allowedRoles={["admin"]} />
  // ========================================

  // if (allowedRoles.length > 0 && user.roles) {
  //   const hasRole = allowedRoles.some((role) => user.roles?.includes(role));
  //   if (!hasRole) {
  //     return <Navigate to={redirectTo} replace />;
  //   }
  // }

  return (
    <Outlet />
  );
}
