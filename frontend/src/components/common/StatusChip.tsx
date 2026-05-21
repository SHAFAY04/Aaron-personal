import * as React from "react";

import { cn } from "@/utils/cn";

export type StatusVariant = "neutral" | "success" | "warning" | "danger";
export type StatusEnumValue = {
  label: string;
  variant: StatusVariant;
  className?: string;
};
export type StatusEnumMap = Record<string | number, StatusEnumValue>;

const VARIANT_CLASSES: Record<StatusVariant, string> = {
  danger:
    "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-700",
  warning:
    "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-warning-500/20 text-warning-700",
  success:
    "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-success-100 text-success-800",
  neutral:
    "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-forest-100 text-forest-700",
};

export type StatusChipProps = {
  enum?: StatusEnumMap;
  value?: string | number | null;
};

export function StatusChip({ value, enum: statusEnum }: StatusChipProps) {

  return (
    <span className={cn(VARIANT_CLASSES[statusEnum?.[value]?.variant])}>
      {statusEnum?.[value]?.label}
    </span>
  );
}

export default StatusChip;
