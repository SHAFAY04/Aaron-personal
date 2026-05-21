import { Check, X, MapPin } from "lucide-react";
import {Button} from "@/components/ui";

export interface PropertyCardProps {
  address: string;
  fields: Array<{ label: string; value: string }>;
  onViewOnMap: (coordinates?: { lat: number; lng: number }) => void;
  showActionButtons?: boolean;
  accepted?: boolean;
  onSetComparable?: (accepted: boolean) => void;
  cardStyle: string;
}

export default function ComparablePropertyCard ({
  address,
  fields,
  onViewOnMap,
  showActionButtons = false,
  accepted = false,
  onSetComparable,
  cardStyle,
}: PropertyCardProps) {
  const acceptButtonVariant: "primary" | "outline" = accepted ? "primary" : "outline";
  const discardButtonVariant: "danger" | "outline" = !accepted ? "danger" : "outline";

  const mapButton = {
    label: "Map",
    icon: MapPin,
    onClick: () => onViewOnMap(),
    variant: "outline" as const,
  };

  const acceptButton = {
    label: "Accept",
    icon: Check,
    onClick: () => onSetComparable?.(true),
    variant: acceptButtonVariant,
  };

  const discardButton = {
    label: "Discard",
    icon: X,
    onClick: () => onSetComparable?.(false),
    variant: discardButtonVariant,
  };

  const actionButtons = showActionButtons ? [mapButton, acceptButton, discardButton] : [mapButton];

  return (
    <div className={cardStyle}>
      <div className="flex items-start justify-between gap-4 mb-3">
        <p className="text-sm font-semibold text-forest-900">{address}</p>
        <div className="flex items-center gap-2">
          {actionButtons.map((button, idx) => (
            <Button
              key={idx}
              onClick={button.onClick}
              icon={button.icon}
              variant={button.variant}
              size="sm"
              className="text-xs font-medium"
            >
              {button.label}
            </Button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        {fields.map((field, index) => (
          <div key={index}>
            <span className="text-xs text-ash-600">{field.label}</span>
            <p className="font-semibold text-forest-900">{field.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
};