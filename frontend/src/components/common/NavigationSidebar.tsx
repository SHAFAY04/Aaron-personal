import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Images from "../../assets/images/Images";
import { navigationItems } from "@/constants/constants";
import { ChevronLeft } from "lucide-react";
import {Button} from "../ui";

interface NavigationSidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export default function NavigationSidebar({ collapsed = false, onToggleCollapse }: NavigationSidebarProps) {
  const location = useLocation();


  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className={`${collapsed ? "w-[68px]" : "w-60"} bg-forest-870 border-r border-forest-810 flex flex-col h-screen transition-all duration-300 relative`}>
      <Button
        onClick={onToggleCollapse}
        className="absolute z-30 top-4 right-0 translate-x-1/2 w-6 h-6 rounded-full border border-forest-650 text-forest-260 hover:text-white p-0 bg-forest-830"
        aria-label="Collapse sidebar"
      >
        <ChevronLeft className={`w-3.5 h-3.5 ${collapsed ? "rotate-180" : ""}`} />
      </Button>

      <div className={`px-3  ${collapsed ? "pt-4 pb-6" : "pt-3 pb-2"} border-b border-forest-810`}>
        <Link to="/" className="flex items-center gap-2">
        {collapsed ? (
          <img src={Images.LogoIcon} alt="Landwise Logo" className="h-7 w-auto mx-auto" />
        ) : (
          <img src={Images.Logo} alt="Landwise Logo" className="w-auto h-12" />
        )}
                </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 py-4">
        {navigationItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex ${collapsed ? "justify-center" : ""} items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all mb-1 ${
              isActive(item.path)
                ? "bg-forest-700 text-white"
                : "text-forest-220 hover:text-white hover:bg-forest-820 hover:"
            }`}
          >
            <item.icon
              className={`w-[18px] h-[18px] flex-shrink-0 ${
                isActive(item.path)
                  ? "text-sand-400"
                    : "text-forest-220 hover:text-white"
              }`}
            />
            {!collapsed && <span>{item.label}</span>}
          </Link>
        ))}
      </div>
    </div>
  );
}