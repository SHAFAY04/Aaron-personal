// SaveConfirmDialog.tsx  ← only file that knows about SWOT/comparables/modes
import { Save, BarChart3, FileText } from "lucide-react";
import {ActionConfirmDialog} from "@/pages/properties/components";
import { ConflictingField, SWOTAnalysis } from "@/types";
import { DialogAction, DialogOption } from "./ActionConfirmDialog";

interface SaveConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (options: {
    includeSwot: boolean;
    includeComparables: boolean;
    generateReport: boolean;
    persistProperty: boolean;
  }) => void;
  onCancel: () => void;
  conflicts?: ConflictingField[];
  swotAnalysis?: SWOTAnalysis | null;
  selectedComparablesCount?: number;
  isUpdating: boolean;
  mode?: "save" | "report" | "swot";
  hasUnsavedChanges?: boolean;
  unresolvedConflictsCount?: number;
}

export default function SaveConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  onCancel,
  conflicts = [],
  swotAnalysis,
  selectedComparablesCount = 0,
  isUpdating,
  mode = "save",
  hasUnsavedChanges = false,
  unresolvedConflictsCount = 0,
}: SaveConfirmDialogProps) {
  const hasSwot = !!swotAnalysis;
  const hasComparables = selectedComparablesCount > 0;
  const hasUnresolvedConflicts = unresolvedConflictsCount > 0;

  const title =
    mode === "report" ? <><FileText className="w-6 h-6 text-forest-420" /> Generate Report</>
    : mode === "swot"  ? <><BarChart3 className="w-6 h-6 text-forest-420" /> SWOT Analysis</>
    :                    <><Save className="w-6 h-6 text-forest-420" /> Save Property Information</>;

  const description =
    mode === "report" ? "Select what you would like to include in the generated report:"
    : mode === "swot"  ? hasUnsavedChanges
        ? "You have unsaved property changes. Generate SWOT now or save first and then generate it."
        : "Generate a SWOT analysis using the current saved property information."
    : "Select what you would like to include in the saved property record:";

  const emptyMessage =
    mode === "report"
      ? "No additional data available. The report will use current property information."
      : "No additional data available. Basic property information will be saved.";

  // Build options only when relevant to this mode
  const options: DialogOption[] = [];
  if (mode !== "swot") {
    if (hasSwot)
      options.push({
        name: "includeSwot",
        label: "Include SWOT Analysis",
        description: mode === "report"
          ? "Add the generated SWOT analysis to the report"
          : "Save the generated SWOT analysis with the property record",
      });
    if (hasComparables)
      options.push({
        name: "includeComparables",
        label: `Include Comparable Properties (${selectedComparablesCount})`,
        description: mode === "report"
          ? "Add the accepted comparable properties to the report"
          : "Save the accepted comparable properties with the property record",
      });
  }

  // Build actions per mode
  const actions: DialogAction[] =
    mode === "report"
      ? [{ key: "report", label: "Generate Report", icon: FileText }]
      : mode === "swot"
      ? hasUnsavedChanges
        ? [
            { key: "swot",        label: "Generate SWOT",        icon: BarChart3, inDropdown: true, dropdownTriggerLabel: "Generate SWOT" },
            { key: "saveAndSwot", label: "Save & Generate SWOT", icon: BarChart3, inDropdown: true, },
          ]
        : [{ key: "swot", label: "Generate SWOT", icon: BarChart3 }]
      : [
          { key: "save",          label: "Save", icon: Save, inDropdown: true, dropdownTriggerLabel: "Save",},
          { key: "saveAndReport", label: "Save & Generate Report", icon: FileText, inDropdown: true, disabled: hasUnresolvedConflicts },
        ];

  const handleConfirm = (actionKey: string, selected: Record<string, boolean>) => {
    onConfirm({
      includeSwot:      !!selected.includeSwot,
      includeComparables: !!selected.includeComparables,
      generateReport:   ["saveAndReport", "report", "swot", "saveAndSwot"].includes(actionKey),
      persistProperty:  ["save", "saveAndReport", "saveAndSwot"].includes(actionKey),
    });
  };

  return (
    <ActionConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      onConfirm={handleConfirm}
      onCancel={onCancel}
      title={title}
      description={description}
      emptyMessage={emptyMessage}
      options={options}
      actions={actions}
      isLoading={isUpdating}
    />
  );
}