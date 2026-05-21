import { ChevronDown, LogOut, Settings } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ROUTES } from "../../constants/routes";
import Cookies from "js-cookie";
import { MenuButton } from "@/components/common";
import { Button } from "@/components/ui";
import { userInitials } from "@/lib/helper";

export default function DashboardHeader() {
  const { user, setUser } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!userMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [userMenuOpen]);

  const handleLogout = () => {
    Cookies.remove("accessToken");
    Cookies.remove("refreshToken");
    queryClient.removeQueries({ queryKey: ["getMe"] });
    setUser(null);
    navigate(ROUTES.LOGIN);
  };

  const handleSettings = () => {
    setUserMenuOpen(false);
    navigate(ROUTES.SETTINGS);
  };

  const handleToggleMenu = () => {
    setUserMenuOpen((prev) => !prev);
  };

  const menuItems = [
    {
      icon: Settings,
      label: "Settings",
      onClick: handleSettings,
      variant: "default" as const,
    },
    {
      icon: LogOut,
      label: "Log out",
      onClick: handleLogout,
      variant: "danger" as const,
    },
  ];

  return (
    <header className="bg-white border-b border-ash-150 sticky top-0 z-40">
      <div className="px-5 py-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg leading-none text-forest-900 font-medium mb-1">
              Welcome back, {user?.fullname?.split(" ")[0] || "User"}!
            </h1>
            <p className="text-sm text-forest-500 leading-tight">
              Landwise NWA • Northwest Arkansas Commercial Real Estate
            </p>
          </div>

          <div className="relative" ref={menuRef}>
            <Button
              onClick={handleToggleMenu}
              className="hover:bg-ash-50 rounded-lg px-2 py-1.5 gap-2.5"
              variant="ghost"
            >
              <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-white font-semibold text-xs">
                {userInitials()}
              </div>
              <span className="text-sm font-medium text-forest-900">{user?.fullname || "User"}</span>
              <ChevronDown
                className={`w-4 h-4 text-forest-500 transition-transform ${userMenuOpen ? "rotate-180" : ""}`}
              />
            </Button>

            {userMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-forest-200 rounded-xl shadow-lg overflow-hidden z-[70]">
                <div className="px-4 py-3 border-b border-forest-130">
                  <p className="text-sm font-semibold text-forest-900">{user?.fullname || "User"}</p>
                  <p className="text-xs text-forest-500 mt-0.5">My Account</p>
                </div>

                <div className="py-2">
                  {menuItems.map((item) => (
                    <MenuButton
                      key={item.label}
                      icon={item.icon}
                      label={item.label}
                      onClick={item.onClick}
                      variant={item.variant}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}