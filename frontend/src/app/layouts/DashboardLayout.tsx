import { Outlet, useLocation } from "react-router-dom";
import { useState, useEffect, Suspense } from "react";
import { DashboardHeader, ErrorBoundary, Loader, NavigationSidebar } from "@/components/common";

export default function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleResize = () => {
      setSidebarCollapsed(window.innerWidth <= 768);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Collapse sidebar on mobile when route changes
  useEffect(() => {
    if (window.innerWidth <= 768) {
      setSidebarCollapsed(true);
    }
  }, [location]);

  const handleToggleCollapse = () => {
    setSidebarCollapsed(prev => !prev);
  };

  return (
    <div className="h-screen bg-ash-50 flex overflow-hidden">
      <NavigationSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleCollapse}
      />

      <main className="flex-1 overflow-auto relative z-0">
        <div className="bg-forest-30 min-h-full">
          <DashboardHeader />
          {/* <Suspense fallback={<Loader fullScreen={false} className="min-h-[60vh]" />}> */}
            <ErrorBoundary>
              <Outlet />
            </ErrorBoundary>
          {/* </Suspense> */}
        </div>
      </main>
    </div>
  );
}