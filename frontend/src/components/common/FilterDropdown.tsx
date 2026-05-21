import { ChevronDown, Loader2, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface FilterDropdownProps {
  label: string;
  isOpen: boolean;
  onToggle: () => void;
  width?: string;
  dropdownWidth?: string;
  value: string;
  options: string[];
  onSelect: (value: string) => void;
  getOptionCount?: (option: string) => number | null;
  searchable?: boolean;
  onSearchChange?: (v: string) => void;
  isPending?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
}

export default function FilterDropdown({
  isOpen,
  onToggle,
  width = "w-[140px]",
  dropdownWidth = "w-56",
  ...props
}: FilterDropdownProps) {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [searchInput, setSearchInput] = useState("");

  // Reset internal search state and notify parent when dropdown closes
  useEffect(() => {
    if (isOpen) return;
    setSearchInput("");
    props.onSearchChange?.("");
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !props.isPending && props.hasMore) {
          props.onLoadMore?.();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isOpen, props.hasMore, props.isPending, props.onLoadMore]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node) && isOpen) {
        onToggle();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, onToggle]);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={onToggle}
        className={`${width} cursor-pointer h-10 px-3 rounded-lg border border-forest-200 text-sm text-forest-650 bg-forest-20 hover:bg-white transition-colors flex items-center justify-between`}
      >
        <span className="truncate">{props.value}</span>
        <ChevronDown className="w-4 h-4 shrink-0" />
      </button>

      {isOpen && (
        <div
          className={`absolute right-0 z-50 ${dropdownWidth} mt-2 bg-white border border-forest-200 rounded-xl shadow-lg overflow-hidden`}
        >
          {props.searchable && (
            <div className="p-2 border-b border-forest-130">
              <div className="flex items-center gap-2 px-2 py-1.5 bg-forest-20 rounded-md border border-forest-200">
                <Search className="w-3.5 h-3.5 text-forest-420 shrink-0" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    props.onSearchChange?.(e.target.value);
                  }}
                  placeholder="Search..."
                  className="flex-1 bg-transparent text-xs text-forest-700 placeholder:text-forest-420 outline-none"
                  autoFocus
                />
              </div>
            </div>
          )}
          <div className="max-h-50 overflow-y-auto">
            {props.options.map((option) => {
              const count = props.getOptionCount?.(option);
              const isSelected = props.value === option;
              return (
                <button
                  key={option}
                  onClick={() => props.onSelect(option)}
                  className={`w-full cursor-pointer px-4 py-2.5 text-left flex items-center justify-between transition-colors text-sm ${
                    isSelected
                      ? "bg-forest-90 text-forest-830 font-medium"
                      : "text-forest-830 hover:bg-forest-50"
                  }`}
                >
                  <span>{option}</span>
                  {count != null && <span className="text-xs text-forest-500">{count}</span>}
                </button>
              );
            })}
            <div ref={sentinelRef} className="h-1" />
            {props.isPending && (
              <div className="py-2 flex justify-center">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-forest-420" />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
