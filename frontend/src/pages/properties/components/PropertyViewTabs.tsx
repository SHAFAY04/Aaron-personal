import { useCallback, useMemo } from "react";
import { Plus, Search, Sparkles, X } from "lucide-react";
import { ConflictingField } from "@/types";
import { propertyDetailTabs } from "@/constants/constants";
import { Button } from "@/components/ui";
import { hasMeaningfulChainRow } from "@/lib/helper";

interface PropertyViewTabsProps {
  activeTab: "detail" | "conflicts" | "comparable" | "swot";
  onTabChange: (tab: "detail" | "conflicts" | "comparable" | "swot") => void;
  conflicts: ConflictingField[];
  onOpenCustomFieldDrawer: () => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

type PropertyViewTabId = PropertyViewTabsProps["activeTab"];

export default function PropertyViewTabs({
  activeTab,
  onTabChange,
  conflicts,
  onOpenCustomFieldDrawer,
  searchQuery = "",
  onSearchChange,
}: PropertyViewTabsProps) {
  const unresolvedConflictsCount = useMemo(() => {
    const all = conflicts ?? [];
    const unresolved = all.filter((conflict) => !conflict.isResolved);

    const nonChain = unresolved.filter(
      (conflict) => String(conflict.field ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "") !== "chainoftitle",
    );

    const chain = unresolved.find(
      (conflict) => String(conflict.field ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "") === "chainoftitle",
    );

    const chainCounts =
      Boolean(chain) &&
      (chain?.sources ?? []).some((src) => Array.isArray(src.value) && (src.value as any[]).some((row) => hasMeaningfulChainRow(row as any)));

    return nonChain.length + (chainCounts ? 1 : 0);
  }, [conflicts]);
  const tabs = useMemo(() => propertyDetailTabs(unresolvedConflictsCount), [unresolvedConflictsCount]);

  const handleTabClick = (tabId: PropertyViewTabId) => {
    onTabChange(tabId);
  };

  return (
    <div className="border-b border-ash-150/80">
      <div className="px-6 pt-4 flex items-center justify-between gap-6">
        {/* Tabs */}
        <div className="flex items-center gap-1">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const isDisabled = tab.disabled;

            return (
              <Button
                key={tab.id}
                variant="ghost"
                onClick={() => handleTabClick(tab.id as PropertyViewTabId)}
                // disabled={isDisabled}
                className={`relative flex items-center gap-2 px-4 py-3 text-sm font-medium transition-all duration-150 rounded-t-lg ${
                  isActive
                    ? "text-primary"
                     : "text-forest-420 hover:text-forest-830 hover:bg-ash-50/60"
                }`}
              >
                <span className={isActive ? "text-primary" : ""}>{tab.icon}</span>
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="px-1.5 py-0.5 bg-amber-500 text-white rounded-full text-[10px] font-bold leading-none min-w-4.5 text-center">
                    {tab.badge}
                  </span>
                )}
                {isActive && (
                  <span className={`absolute ${activeTab === "detail" ? "-bottom-1" : "bottom-0"} left-2 right-2 h-0.5 bg-primary rounded-full`} />
                )}
              </Button>
            );
          })}
        </div>

       {activeTab === "detail" && (
        <div className="flex items-center gap-2 pb-2">
          <div className="relative flex items-center justify-end w-full">
             <div
              className={`relative flex items-center transition-all duration-300 ${
                searchQuery ? "w-75" : "w-42.5"
              }`}
            >
            <Search className="absolute left-3.5 w-4 h-4 text-forest-420 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search fields"
              className={"w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-ash-150 rounded-lg shadow-sm focus:outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/15 placeholder:text-forest-420/50 text-forest-830 transition-all"}
            />
            {searchQuery && (
              <Button
                variant="ghost"
                onClick={() => onSearchChange("")}
                className="absolute right-3 p-0.5 rounded-full hover:bg-ash-150 transition-colors"
              >
                <X className="w-4 h-4 text-forest-420" />
              </Button>
            )}
            </div>
          </div>
        <Button
          variant="primary"
          onClick={onOpenCustomFieldDrawer}
          className="w-full"
        >
          <Plus className="w-4 h-4" />
          Custom Field
        </Button>
          </div>
        )}
      </div>
    </div>
  );
}
