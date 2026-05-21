import { Navigate, Outlet } from "react-router-dom";
import { Loader } from "@/components/common";
import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants/routes";

export function PublicRoute() {
  const { user, loading } = useAuth();

  if (loading) return <Loader />;
  if (user) return <Navigate to={ROUTES.HOME} replace />;

  return <Outlet />;
}
