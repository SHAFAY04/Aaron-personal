import { Calendar, ChevronDown } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "../ui";

interface DateRangeFilterProps {
  label: string;
  startDate?: string;
  endDate?: string;
  onDateChange: (value: { startDate?: string; endDate?: string }) => void;
  isOpen: boolean;
  onToggle: () => void;
  width?: string;
  dropdownWidth?: string;
  disableFutureDates?: boolean;
}

type PresetKey = "today" | "yesterday" | "lastWeek" | "lastMonth" | "lastQuarter";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAY_LABELS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const parseIsoDate = (value?: string) => {
  if (!value) return undefined;
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return undefined;
  return new Date(y, m - 1, d);
};

const formatIsoDate = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const formatDisplayDate = (value?: string) => {
  const date = parseIsoDate(value);
  if (!date) return "";
  return date
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "2-digit",
    })
    .replace(/,/g, "");
};

const formatRangeLabel = (startDate?: string, endDate?: string) => {
  if (!startDate && !endDate) return "Select date range";
  if (startDate && endDate) return `${formatDisplayDate(startDate)} - ${formatDisplayDate(endDate)}`;
  return formatDisplayDate(startDate || endDate);
};

const toDateOnly = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);

const addMonths = (date: Date, months: number) =>
  new Date(date.getFullYear(), date.getMonth() + months, 1);

const isSameMonth = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

const getMondayIndex = (date: Date) => {
  const day = date.getDay();
  return day === 0 ? 6 : day - 1;
};

const getCalendarDays = (viewDate: Date) => {
  const monthStart = startOfMonth(viewDate);
  const offset = getMondayIndex(monthStart);
  const gridStart = new Date(monthStart.getTime() - offset * DAY_MS);
  return Array.from({ length: 42 }, (_, i) => new Date(gridStart.getTime() + i * DAY_MS));
};

const isSameDay = (a?: Date, b?: Date) => {
  if (!a || !b) return false;
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
};

const isDateInRange = (date: Date, start?: Date, end?: Date) => {
  if (!start || !end) return false;
  const t = date.getTime();
  return t >= start.getTime() && t <= end.getTime();
};

const getPresetRange = (preset: PresetKey) => {
  const today = toDateOnly(new Date());
  if (preset === "today") return { start: today, end: today };
  if (preset === "yesterday") {
    const d = new Date(today.getTime() - DAY_MS);
    return { start: d, end: d };
  }
  if (preset === "lastWeek") return { start: new Date(today.getTime() - 6 * DAY_MS), end: today };
  if (preset === "lastMonth") return { start: new Date(today.getTime() - 29 * DAY_MS), end: today };
  return { start: new Date(today.getTime() - 89 * DAY_MS), end: today };
};

export default function DateRangeFilter({
  label,
  startDate,
  endDate,
  onDateChange,
  isOpen,
  onToggle,
  width = "w-[180px]",
  dropdownWidth = "w-[430px]",
  disableFutureDates = true,
}: DateRangeFilterProps) {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const monthListRef = useRef<HTMLDivElement>(null);
  const yearListRef = useRef<HTMLDivElement>(null);
  const todayDate = useMemo(() => toDateOnly(new Date()), []);

  const [draftStartDate, setDraftStartDate] = useState<string | undefined>(undefined);
  const [draftEndDate, setDraftEndDate] = useState<string | undefined>(undefined);
  const [viewMonth, setViewMonth] = useState<Date>(startOfMonth(todayDate));
  const [monthDropdownOpen, setMonthDropdownOpen] = useState(false);
  const [yearDropdownOpen, setYearDropdownOpen] = useState(false);

  const value = formatRangeLabel(startDate, endDate);

  useEffect(() => {
  // Sync draft state when main dropdown opens
  if (isOpen) {
    setDraftStartDate(startDate);
    setDraftEndDate(endDate);
    const initialView = parseIsoDate(startDate) || parseIsoDate(endDate) || todayDate;
    setViewMonth(startOfMonth(initialView));
  } else {
    // Reset sub-dropdowns when main dropdown closes
    setMonthDropdownOpen(false);
    setYearDropdownOpen(false);
  }

  // Handle outside clicks for main dropdown and sub-dropdowns
  function handleClickOutside(e: MouseEvent) {
    if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node) && isOpen) {
      onToggle();
    }
    if (monthListRef.current && !monthListRef.current.contains(e.target as Node)) {
      setMonthDropdownOpen(false);
    }
    if (yearListRef.current && !yearListRef.current.contains(e.target as Node)) {
      setYearDropdownOpen(false);
    }
  }

  document.addEventListener("mousedown", handleClickOutside);
  return () => document.removeEventListener("mousedown", handleClickOutside);
}, [isOpen, startDate, endDate, onToggle]);
  
  const draftStart = parseIsoDate(draftStartDate);
  const draftEnd = parseIsoDate(draftEndDate);
  const visualRangeEnd = draftEnd || draftStart;
  const calendarDays = getCalendarDays(viewMonth);

  const canGoNextMonth = !disableFutureDates || !isSameMonth(viewMonth, todayDate);

  const handleDayClick = (day: Date) => {
  const dayOnly = toDateOnly(day);
  const isFuture = disableFutureDates && dayOnly.getTime() > todayDate.getTime();
  if (isFuture) return;

  const iso = formatIsoDate(dayOnly);

  if (!draftStartDate) {
    setDraftStartDate(iso);
    setDraftEndDate(undefined);
    return;
  }

  const startObj = parseIsoDate(draftStartDate);
  const endObj = parseIsoDate(draftEndDate);

  if (isSameDay(dayOnly, startObj) || isSameDay(dayOnly, endObj)) {
    setDraftStartDate(iso);
    setDraftEndDate(undefined);
    return;
  }

  if (startObj && dayOnly.getTime() < startObj.getTime()) {
    setDraftStartDate(iso);
    return;
  }

  if (!endObj || dayOnly.getTime() > endObj.getTime()) {
    setDraftEndDate(iso);
    return;
  }

  const distToStart = Math.abs(dayOnly.getTime() - startObj!.getTime());
  const distToEnd = Math.abs(dayOnly.getTime() - endObj.getTime());
  if (distToStart <= distToEnd) {
    setDraftStartDate(iso);
  } else {
    setDraftEndDate(iso);
  }
};

  return (
    <div className="relative" ref={dropdownRef}>
      <button onClick={onToggle}
        className={`${width} cursor-pointer h-10 px-3 rounded-lg border border-forest-200 text-sm text-forest-650 bg-forest-20 hover:bg-white transition-colors flex items-center justify-between`}
      >
        <span className="truncate">{value}</span>
        <ChevronDown className="w-4 h-4 shrink-0" />
      </button>

      {isOpen && (
        <div className={`absolute right-0 z-50 ${dropdownWidth} mt-2 bg-white border border-forest-200 rounded-xl shadow-lg lg:h-[350px] xl:h-max overflow-y-auto`}>
          <div className="p-3 border-b border-forest-130 flex items-center gap-2 text-sm font-medium text-forest-830">
            <Calendar className="w-4 h-4" />
            <span>{label}</span>
          </div>

          <div className="flex">
            <div className="w-36 border-r border-forest-130 p-2 space-y-1">
              {[
                { key: "today", label: "Today" },
                { key: "yesterday", label: "Yesterday" },
                { key: "lastWeek", label: "Last week" },
                { key: "lastMonth", label: "Last month" },
                { key: "lastQuarter", label: "Last quarter" },
              ].map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => {
                    const range = getPresetRange(preset.key as PresetKey);
                    setDraftStartDate(formatIsoDate(range.start));
                    setDraftEndDate(formatIsoDate(range.end));
                    setViewMonth(startOfMonth(range.end));
                  }}
                  className="w-full text-left px-2 py-1.5 rounded-md text-sm text-forest-650 hover:bg-forest-50"
                >
                  {preset.label}
                </button>
              ))}
              <Button
                variant="ghost"
                onClick={() => {
                   onDateChange({
                    startDate: null,
                    endDate: null,
                  });
                }}
                className="w-full justify-start px-2 py-1.5 text-primary rounded-md text-sm mt-4"
              >
                Reset
              </Button>
            </div>

            <div className="flex-1 p-3">
              <div className="flex items-center justify-between mb-3 gap-1">
                <button
                  type="button"
                  onClick={() => setViewMonth((prev) => addMonths(prev, -1))}
                  className="w-8 h-8 shrink-0 rounded-md hover:bg-forest-50 text-forest-700"
                  aria-label="Previous month"
                >
                  &lt;
                </button>
                <div className="flex items-center gap-1 flex-1 justify-center">
                  {/* Month custom listbox */}
                  <div className="relative" ref={monthListRef}>
                    <button
                      type="button"
                      onClick={() => { setMonthDropdownOpen(p => !p); setYearDropdownOpen(false); }}
                      className="text-sm font-semibold text-forest-830 bg-transparent border border-forest-130 rounded px-2 py-0.5 cursor-pointer hover:bg-forest-50 focus:outline-none flex items-center gap-1"
                    >
                      {new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1).toLocaleDateString("en-US", { month: "long" })}
                      <ChevronDown className="w-3 h-3 shrink-0" />
                    </button>
                    {monthDropdownOpen && (
                      <div className="absolute top-full left-0 z-60 mt-1 bg-white border border-forest-200 rounded-lg shadow-lg max-h-40 overflow-y-auto min-w-27.5">
                        {Array.from({ length: 12 }, (_, i) => {
                          const monthDate = new Date(viewMonth.getFullYear(), i, 1);
                          const isFutureMonth = disableFutureDates && monthDate > todayDate;
                          const isSelected = viewMonth.getMonth() === i;
                          return (
                            <button
                              key={i}
                              type="button"
                              disabled={isFutureMonth}
                              onClick={() => {
                                if (isFutureMonth) return;
                                setViewMonth(prev => {
                                  const next = new Date(prev.getFullYear(), i, 1);
                                  return disableFutureDates && next > todayDate ? startOfMonth(todayDate) : next;
                                });
                                setMonthDropdownOpen(false);
                              }}
                              className={`w-full text-left px-3 py-1.5 text-sm transition-colors ${
                                isSelected ? "bg-forest-90 text-forest-830 font-medium" : "text-forest-700 hover:bg-forest-50"
                              } ${isFutureMonth ? "opacity-30 cursor-not-allowed" : ""}`}
                            >
                              {monthDate.toLocaleDateString("en-US", { month: "long" })}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  {/* Year custom listbox */}
                  <div className="relative" ref={yearListRef}>
                    <button
                      type="button"
                      onClick={() => { setYearDropdownOpen(p => !p); setMonthDropdownOpen(false); }}
                      className="text-sm font-semibold text-forest-830 bg-transparent border border-forest-130 rounded px-2 py-0.5 cursor-pointer hover:bg-forest-50 focus:outline-none flex items-center gap-1"
                    >
                      {viewMonth.getFullYear()}
                      <ChevronDown className="w-3 h-3 shrink-0" />
                    </button>
                    {yearDropdownOpen && (
                      <div className="absolute top-full left-0 z-60 mt-1 bg-white border border-forest-200 rounded-lg shadow-lg max-h-40 overflow-y-auto min-w-17.5">
                        {Array.from({ length: 50 }, (_, i) => {
                          const year = todayDate.getFullYear() - 49 + i;
                          const isFutureYear = disableFutureDates && year > todayDate.getFullYear();
                          const isSelected = viewMonth.getFullYear() === year;
                          return (
                            <button
                              key={year}
                              type="button"
                              disabled={isFutureYear}
                              onClick={() => {
                                if (isFutureYear) return;
                                setViewMonth(prev => {
                                  const next = new Date(year, prev.getMonth(), 1);
                                  return disableFutureDates && next > todayDate ? startOfMonth(todayDate) : next;
                                });
                                setYearDropdownOpen(false);
                              }}
                              className={`w-full text-left px-3 py-1.5 text-sm transition-colors ${
                                isSelected ? "bg-forest-90 text-forest-830 font-medium" : "text-forest-700 hover:bg-forest-50"
                              } ${isFutureYear ? "opacity-30 cursor-not-allowed" : ""}`}
                            >
                              {year}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canGoNextMonth}
                  onClick={() => setViewMonth((prev) => addMonths(prev, 1))}
                  className={`w-8 h-8 shrink-0 rounded-md text-forest-700 ${
                    canGoNextMonth ? "hover:bg-forest-50" : "opacity-30 cursor-not-allowed"
                  }`}
                  aria-label="Next month"
                >
                  &gt;
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 mb-1">
                {WEEKDAY_LABELS.map((d) => (
                  <div key={d} className="h-8 flex items-center justify-center text-xs text-forest-500 font-medium">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((day) => {
                  const dayOnly = toDateOnly(day);
                  const outOfMonth = dayOnly.getMonth() !== viewMonth.getMonth();
                  const disabled = disableFutureDates && dayOnly.getTime() > todayDate.getTime();
                  const selectedStart = isSameDay(dayOnly, draftStart);
                  const selectedEnd = isSameDay(dayOnly, visualRangeEnd);
                  const inRange = isDateInRange(dayOnly, draftStart, visualRangeEnd);

                  return (
                    <button
                      key={formatIsoDate(dayOnly)}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleDayClick(dayOnly)}
                      className={`h-8 rounded-md text-sm transition-colors ${
                        selectedStart || selectedEnd
                          ? "bg-forest-700 text-white"
                          : inRange
                            ? "bg-forest-650 text-white"
                            : outOfMonth
                              ? "text-forest-340"
                              : "text-forest-700 hover:bg-forest-50"
                      } ${disabled ? "opacity-30 cursor-not-allowed" : ""}`}
                    >
                      {dayOnly.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="p-3 border-t border-forest-130 flex items-center justify-between">
            <div className="text-xs text-forest-500 truncate pr-3">
              {draftStartDate && draftEndDate
                ? `${formatDisplayDate(draftStartDate)} – ${formatDisplayDate(draftEndDate)}`
                : draftStartDate
                  ? `${formatDisplayDate(draftStartDate)} – select end date`
                  : "No date selected"}
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                onClick={() => {
                  onDateChange({
                    startDate: draftStartDate,
                    endDate: draftEndDate,
                  });
                  onToggle();
                }}
                className="h-8 px-3 rounded-lg text-xs font-medium"
              >
                Search
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
