import { useEffect, useRef, useState } from "react";
import { ChevronDown, LucideIcon } from "lucide-react";
import { Button, Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui";
import { useForm } from "react-hook-form";
import { FieldType, FormFieldComponent } from "@/components/common";

export interface DialogOption {
  name: string;
  label: string;
  description?: string;
}

export interface DialogAction {
  key: string;
  label: string;
  icon?: React.ElementType;
  variant?: "primary" | "outline" | "ghost";
  disabled?: boolean;
  /** When true, this action is grouped into a split-button dropdown */
  inDropdown?: boolean;
  /** Label shown on the trigger button when this is the first dropdown item */
  dropdownTriggerLabel?: string;
}

interface ActionConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (actionKey: string, selectedOptions: Record<string, boolean>) => void;
  onCancel: () => void;
  title?: React.ReactNode;
  description?: string;
  emptyMessage?: string;
  options?: DialogOption[];
  actions: DialogAction[];
  isLoading?: boolean;
  activeActionKey?: string | null;
}

export default function ActionConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  onCancel,
  title,
  description,
  emptyMessage = "No additional data available to include.",
  options = [],
  actions,
  isLoading = false,
  activeActionKey = null,
}: ActionConfirmDialogProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const defaultValues = Object.fromEntries(options.map((o) => [o.name, false]));
  const { control, watch, reset, setValue } = useForm<Record<string, boolean>>({ defaultValues });

  useEffect(() => {
    if (open) {
      reset(defaultValues);
      setDropdownOpen(false);
    }
  }, [open]);

  useEffect(() => {
    if (!isLoading) setDropdownOpen(false);
  }, [isLoading]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handle = (e: MouseEvent) => {
      if (!dropdownRef.current?.contains(e.target as Node)) setDropdownOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [dropdownOpen]);

  const handleConfirm = (actionKey: string) => {
    onConfirm(actionKey, watch());
  };

  // Split actions into inline vs dropdown
  const inlineActions = actions.filter((a) => !a.inDropdown);
  const dropdownActions = actions.filter((a) => a.inDropdown);
  const dropdownTriggerLabel =
    dropdownActions.find((a) => a.dropdownTriggerLabel)?.dropdownTriggerLabel ??
    dropdownActions[0]?.label;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-forest-900 flex items-center gap-2">
            {title}
          </DialogTitle>
        </DialogHeader>

        <div className="py-4">
          {description && <p className="text-ash-600 mb-6">{description}</p>}

          {/* Options (checkboxes) */}
          {options.length > 0 ? (
            <div className="space-y-4 mb-6">
              {options.map((option) => (
                <div
                  key={option.name}
                  className="p-4 border border-forest-150 rounded-lg hover:border-forest-420 transition-colors cursor-pointer"
                  onClick={() => setValue(option.name, !watch(option.name))}
                >
                  <FormFieldComponent
                    field={{ name: option.name, label: "", type: FieldType.CHECKBOX, placeholder: option.label }}
                    control={control}
                    errors={{}}
                  />
                  {option.description && (
                    <p className="text-sm text-ash-600 ml-6">{option.description}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 bg-ash-50 rounded-lg text-center text-sm text-ash-600 mb-6">
              {emptyMessage}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              onClick={onCancel}
              variant="outline"
              disabled={isLoading}
              className="flex-1"
            >
              Cancel
            </Button>

            {/* Inline actions */}
            {inlineActions.map((action) => (
              <Button
                key={action.key}
                onClick={() => handleConfirm(action.key)}
                variant={action.variant ?? "primary"}
                isLoading={activeActionKey === action.key && isLoading}
                disabled={isLoading || action.disabled}
                className="flex-1 flex items-center gap-2"
                icon={action.icon as LucideIcon}
              >
                {action.label}
              </Button>
            ))}

            {/* Dropdown (split button) */}
            {dropdownActions.length > 0 && (
              <div ref={dropdownRef} className="relative flex-1">
                <Button
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  disabled={isLoading}
                  variant="primary"
                  className="w-full flex items-center gap-2"
                  icon={dropdownActions[0]?.icon as LucideIcon}
                >
                  {dropdownTriggerLabel}
                  <ChevronDown className="h-4 w-4" />
                </Button>

                {dropdownOpen && (
                  <div className="absolute bottom-full right-0 mb-1 w-full bg-white border border-forest-200 rounded-lg shadow-lg overflow-hidden z-50">
                    {dropdownActions.map((action, i) => (
                      <>
                        {i > 0 && <div key={`sep-${i}`} className="h-px bg-forest-100 mx-3" />}
                        <Button
                          key={action.key}
                          variant="ghost"
                          onClick={() => handleConfirm(action.key)}
                          disabled={isLoading || action.disabled}
                          isLoading={activeActionKey === action.key && isLoading}
                          className="w-full justify-start flex items-center gap-2 px-4 py-2.5 text-sm text-forest-830 hover:bg-forest-50"
                          icon={action.icon as LucideIcon}
                        >
                          {action.label}
                        </Button>
                      </>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}