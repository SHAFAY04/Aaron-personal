import {Button} from "@/components/ui";

const PropertyButton = ({
  label,
  subLabel,
  isSelected,
  dotClass,
  selectedLabel,
  selectedLabelClass,
  onClick,
}: {
  label: string;
  subLabel?: string;
  isSelected: boolean;
  dotClass: string;
  selectedLabel: string;
  selectedLabelClass: string;
  onClick: () => void;
}) => (
  <Button
  variant="ghost"
    onClick={onClick}
    className={`cursor-pointer w-full text-left justify-start rounded-lg border transition-all ${
      isSelected
        ? "border-primary bg-secondary/50 shadow-sm"
        : "border-ash-150 bg-white hover:border-primary hover:bg-secondary/60"
    }`}
  >
    <div className="flex items-start justify-between gap-2 w-full">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <div className={`w-3 h-3 rounded-full ${dotClass}`} />
          <span className="font-medium text-sm text-forest-830 truncate">{label}</span>
        </div>
        {subLabel && <p className="text-xs text-ash-600 truncate">{subLabel}</p>}
        </div>
      {isSelected && (
        <div className={`${selectedLabelClass} text-xs font-medium mt-1`}>{selectedLabel}</div>
      )}
    </div>
  </Button>
);

export default PropertyButton;