import { ChevronDown, ChevronUp, Edit2, Link, Trash2 } from "lucide-react";
import { Button } from "@/components/ui";
import { PropertyFieldValueType } from "@/types";
import SearchHighlight from "./SearchHighlight";
import ReferenceChip from "./ReferenceChip";
import { useState } from "react";
import { formatDate } from "@/lib/helper";

const BOOLEAN_YES = new Set(["yes", "true"]);
const BOOLEAN_NO = new Set(["no", "false"]);
const LIST_TRUNCATE_LIMIT = 5;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}(?:[T\s].*)?$/;

const formatMaybeDate = (raw: string) => {
  const trimmed = raw.trim();
  if (!ISO_DATE_PATTERN.test(trimmed)) return trimmed;

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return trimmed;

  try {
    return formatDate(trimmed);
  } catch {
    return trimmed;
  }
};

interface FieldCardProps {
  label: string;
  value: unknown;
  valueType?: PropertyFieldValueType;
  rawValue?: unknown;
  isEditing: boolean;
  editValue: string;
  editable?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onSave: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onEditValueChange: (value: string) => void;
  searchQuery?: string;
  statusChip?: string;
  sourceChip?: string;
  referenceLink?: string;
  variant?: "compact" | "list";
}

function classifyValue(display: string): "boolean-yes" | "boolean-no" | "text" {
  const lower = display.trim().toLowerCase();
  if (BOOLEAN_YES.has(lower)) return "boolean-yes";
  if (BOOLEAN_NO.has(lower)) return "boolean-no";
  return "text";
}

export default function FieldCard({
  label,
  value,
  valueType,
  rawValue,
  isEditing,
  editValue,
  editable = true,
  onEdit,
  onDelete,
  onSave,
  onKeyDown,
  onEditValueChange,
  searchQuery,
  statusChip,
  sourceChip,
  referenceLink,
  variant,
}: FieldCardProps) {
  const [expanded, setExpanded] = useState(false);

  const formatDisplayValue = (rawValue: unknown): string => {
    if (rawValue == null) return "—";
    if (Array.isArray(rawValue)) {
      const formatted = rawValue
        .map((item) => {
          if (item == null) return "";
          if (typeof item === "string") return item.trim();
          if (typeof item === "number" || typeof item === "boolean") return String(item);
          try {
            return JSON.stringify(item);
          } catch {
            return String(item);
          }
        })
        .filter((item) => item.length > 0)
        .join(", ");

      return formatted || "—";
    }

    if (typeof rawValue === "string") {
      const trimmed = rawValue.trim();
      if (!trimmed) return "—";
      return formatMaybeDate(trimmed);
    }
    if (typeof rawValue === "number" || typeof rawValue === "boolean") return String(rawValue);

    try {
      return JSON.stringify(rawValue);
    } catch {
      return String(rawValue);
    }
  };

  const displayValue = formatDisplayValue(value);
  const chipLabel = statusChip || sourceChip;
  const normalizedChipLabel = chipLabel?.trim().toLowerCase();
  const shouldShowChip = !!normalizedChipLabel && normalizedChipLabel !== "database";
  const effectiveReferenceLink = normalizedChipLabel === "modified" ? undefined : referenceLink;

  const displayType = classifyValue(displayValue);
  const isBoolean = displayType === "boolean-yes" || displayType === "boolean-no";
  const isArrayType =
    valueType === "array-string" ||
    valueType === "array-number" ||
    valueType === "array-object" ||
    valueType === "array-mixed";
  const isList = isArrayType;

  const listItems = (() => {
    if (!isList) return [];

    // After edits, the section stores the value as a string; prefer parsing the current display value.
    if (typeof value === "string") {
      const fromValue = value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
      if (fromValue.length > 0) return fromValue;
    }

    if (!Array.isArray(rawValue)) return [];

    return rawValue
      .map((item) => {
        if (item == null) return "";
        if (typeof item === "string" || typeof item === "number" || typeof item === "boolean") {
          return String(item).trim();
        }
        try {
          return JSON.stringify(item);
        } catch {
          return String(item);
        }
      })
      .filter(Boolean);
  })();
  const needsTruncation = listItems.length > LIST_TRUNCATE_LIMIT;
  const visibleItems = expanded ? listItems : listItems.slice(0, LIST_TRUNCATE_LIMIT);
  const hiddenCount = listItems.length - LIST_TRUNCATE_LIMIT;

  return (
    <div
      className={`group relative rounded-xl transition-all duration-200 h-full bg-ash-50/50 hover:bg-white hover:shadow-[0_2px_12px_rgba(0,0,0,0.06)] ring-1 ring-ash-150/60 hover:ring-ash-150 ${isList ? "p-5" : "p-4 min-h-22"
        }`}
    >
      <div className="flex justify-between items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-forest-420 leading-tight">
            <SearchHighlight text={label} query={searchQuery} />
          </label>
          {effectiveReferenceLink && !shouldShowChip && (
            <Button
              type="button"
              variant="ghost"
              aria-label="Open reference link"
              className="inline-flex items-center justify-center rounded-md p-1 text-forest-450 hover:bg-ash-150 transition-colors"
              onClick={() => {
                window.open(effectiveReferenceLink, "_blank", "noopener,noreferrer");
              }}
            >
              <Link className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
        {editable && !isEditing && (
          <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
            <Button icon={Edit2} onClick={onEdit} className="p-1 rounded-md hover:bg-ash-150 transition-colors w-6 h-6" variant="ghost">
              
            </Button>
            <Button icon={Trash2} onClick={onDelete} className="p-1 rounded-md w-6 h-6 text-danger-600 hover:bg-danger-500/10 transition-colors" variant="ghost">
            </Button>
          </div>
        )}
        {shouldShowChip && (
          <ReferenceChip
            label={chipLabel}
            link={effectiveReferenceLink}
          />
        )}
      </div>


      <div className="mt-2">
        {isEditing ? (
          <textarea
            value={editValue}
            onChange={(e) => onEditValueChange(e.target.value)}
            onBlur={onSave}
            onKeyDown={onKeyDown}
            className="w-full text-sm text-forest-830 font-semibold bg-white border border-forest-420/30 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            autoFocus
          />
        ) : isBoolean ? (
          <span className={`inline-flex items-center gap-1.5 rounded-full ${["Yes", "No"].includes(displayValue) ? "px-3 py-1 text-[13px] bg-ash-100" : "p-0 text-[14px] text-forest-830 wrap-break-word leading-snug"} font-semibold ${displayValue === "Yes" ? "text-success-500 ring-success-500/40 ring-1" : displayValue == "No" ? "text-danger-500 ring-danger-500/40 ring-1" : ""} `}>
            <span className={`h-1.5 w-1.5 rounded-full ${displayValue === "Yes" ? "bg-success-500" : displayValue == "No" ? "bg-danger-500" : "hidden"}`} />
            {displayValue}
          </span>
        ) : isList ? (
          <div className="space-y-1.5">
            <div className="flex flex-wrap gap-1.5">
              {visibleItems.map((item, i) => (
                <span
                  key={i}
                  className="inline-block rounded-md bg-white px-2.5 py-1 text-[12.5px] font-medium text-forest-700 ring-1 ring-ash-200/80 leading-snug"
                >
                  <SearchHighlight text={item} query={searchQuery} />
                </span>
              ))}
            </div>
            {needsTruncation && (
              <button
                type="button"
                onClick={() => setExpanded((p) => !p)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-primary/80 transition-colors mt-1"
              >
                {expanded ? (
                  <>Show less <ChevronUp className="w-3 h-3" /></>
                ) : (
                  <>+{hiddenCount} more <ChevronDown className="w-3 h-3" /></>
                )}
              </button>
            )}
          </div>
        ) : (
          <p className="text-[14px] font-semibold text-forest-830 wrap-break-word leading-snug">
            <SearchHighlight text={displayValue} query={searchQuery} />
          </p>
        )}
      </div>

    </div>
  );
}

export function getFieldSpan(value: string | undefined | null): 1 | 2 {
  if (!value) return 1;
  const commaCount = (value.match(/,/g) || []).length;
  if (commaCount > 3 || value.length > 120) return 2;
  return 1;
}