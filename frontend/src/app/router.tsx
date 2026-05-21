import { lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import { ProtectedRoute, PublicRoute } from "./wrappers";
import { RootLayout, DashboardLayout, AuthLayout } from "./layouts";
import { ROUTES } from "../constants/routes";
import { ErrorPage, NotFoundPage } from "@/pages";

// Lazy-loaded page components for route-level code splitting
const DashboardPage = lazy(() => import("@/pages/dashboard/DashboardPage"));
const PropertiesPage = lazy(() => import("@/pages/properties/PropertiesPage"));
const PropertyDetailPage = lazy(() => import("@/pages/properties/PropertyDetailPage"));
const ReportsPage = lazy(() => import("@/pages/reports/ReportsPage"));
const DocumentsPage = lazy(() => import("@/pages/documents/DocumentsPage"));
const ClientsPage = lazy(() => import("@/pages/clients/ClientsPage"));
const MapsPage = lazy(() => import("@/pages/maps/MapsPage"));
const SettingsPage = lazy(() => import("@/pages/settings/SettingsPage"));
const LoginPage = lazy(() => import("@/pages/auth/LoginPage"));
const SignupPage = lazy(() => import("@/pages/auth/SignupPage"));

// Error handler for router
const handleRouterError = (error: any) => {
  console.error("Router error:", error);
};

export const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    errorElement: <ErrorPage />,
    children: [
      // Protected Routes (require authentication)
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <DashboardLayout />,
            children: [
              {
                index: true,
                element: <DashboardPage />,
              },
              {
                path: "properties",
                element: <PropertiesPage />,
              },
              {
                path: "properties/:id",
                element: <PropertyDetailPage />,
              },
              {
                path: "properties/:realestatePropertyId",
                element: <PropertyDetailPage />,
              },
              {
                path: "reports",
                element: <ReportsPage />,
              },
              {
                path: "documents",
                element: <DocumentsPage />,
              },
              {
                path: "clients",
                element: <ClientsPage />,
              },
              {
                path: "maps",
                element: <MapsPage />,
              },
              {
                path: "settings",
                element: <SettingsPage />,
              },
              // Add more protected routes: { path: "profile", element: <ProfilePage /> }
            ],
          },
        ],
      },

      // Public Routes (redirect if already authenticated)
      {
        element: <PublicRoute />,
        children: [
          {
            element: <AuthLayout />,
            children: [
              {
                path: ROUTES.LOGIN,
                element: <LoginPage />,
              },
              {
                path: ROUTES.SIGNUP,
                element: <SignupPage />,
              },
            ],
          },
        ],
      },

      // 404 Catch-all
      {
        path: ROUTES.NOT_FOUND,
        element: <NotFoundPage />,
      },
    ],
  },
]);

// Handle router errors
router.subscribe(({ errors }) => {
  if (errors) {
    errors.forEach((error) => handleRouterError(error));
  }
});
