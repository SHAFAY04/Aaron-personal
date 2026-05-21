import { Button } from "@/components/ui";
import { Link } from "lucide-react";

interface ReferenceChipProps {
  label?: string;
  link?: string;
  className?: string;
  isRoot?: boolean;
}

const getDisplayLabel = (label?: string) =>
  label?.trim().toLowerCase() === 'document' ? 'Doc' : label;

export default function ReferenceChip({
  label,
  link,
  className = '',
  isRoot = false,
}: ReferenceChipProps) {
  const normalizedLabel = label?.trim().toLowerCase();
  const normalizedLink = link?.trim();

  if (!normalizedLabel || normalizedLabel === 'database') {
    return null;
  }

  const isAlwaysVisibleChip = normalizedLabel === 'custom' || normalizedLabel === 'modified';
  if (!isAlwaysVisibleChip && !normalizedLink) {
    return null;
  }

  const displayLabel = getDisplayLabel(label);
  const effectiveLink = normalizedLabel === 'modified' ? undefined : normalizedLink;
  const chipClassName = normalizedLabel === 'custom'
    ? 'bg-blue-100 text-blue-700'
    : normalizedLabel === 'modified'
      ? 'bg-emerald-100 text-emerald-700'
      : 'bg-sky-100 text-sky-700';

  const tooltipArrowClassName = normalizedLabel === 'custom'
    ? 'border-t-blue-100'
    : normalizedLabel === 'modified'
      ? 'border-t-emerald-100'
      : 'border-t-sky-100';

  const chipContent = (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${chipClassName} ${className}`.trim()}>
      {displayLabel}
    </span>
  );

  return (
    <span className="relative inline-flex group/chip">
      {effectiveLink ? (
        <Button
          type="button"
          variant="ghost"
          className="inline-flex items-center rounded-full p-1"
          aria-label={`Open ${label} reference link`}
          onClick={() => {
            window.open(effectiveLink, '_blank', 'noopener,noreferrer');
          }}
        >
          <Link className={`${isRoot ? "w-4 h-4" : "w-3.5 h-3.5"}`} />
          {/* {chipContent} */}
        </Button>
      ) : (
        chipContent
      )}

      {/* <span className={`pointer-events-none absolute left-1/2 top-0 z-30 hidden -translate-x-1/2 -translate-y-[calc(100%+10px)] whitespace-nowrap rounded-[10px] px-4 py-2 text-xs font-semibold group-hover/chip:block group-focus-within/chip:block ${chipClassName}`}>
        {label}
        <span className={`absolute left-1/2 top-full h-0 w-0 -translate-x-1/2 border-l-[10px] border-r-[10px] border-t-[10px] border-l-transparent border-r-transparent ${tooltipArrowClassName}`} />
      </span> */}
      {effectiveLink && <span
        className={`pointer-events-none absolute left-1/2 top-0 z-30 hidden -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-[10px] px-4 py-2 text-xs font-semibold group-hover/chip:block group-focus-within/chip:block ${chipClassName}`}
      >
        <span className="block max-w-50 truncate text-center">
          {displayLabel}
        </span>

        <span
          className={`absolute left-1/2 top-full h-0 w-0 -translate-x-1/2 border-l-10 border-r-10 border-t-10 border-l-transparent border-r-transparent ${tooltipArrowClassName}`}
        />
      </span>}

    </span>
  );
}
