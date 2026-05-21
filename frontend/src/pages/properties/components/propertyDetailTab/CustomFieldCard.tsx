import {Button} from "@/components/ui";
import { PropertyField } from "@/types";
import { Plus, Trash2 } from "lucide-react";

interface CustomFieldCardProps {
  field: PropertyField;
  addedInfo?: { sectionId: string; sectionName: string; value: string };
  listingSectionName?: string;
  onAdd: (field: PropertyField) => void;
  onDelete: (field: PropertyField) => void;
}

export default function CustomFieldCard ({ field, addedInfo, listingSectionName, onAdd, onDelete }: CustomFieldCardProps) {
  const actionButtons = [
    {
      icon: Trash2,
      onClick: () => onDelete(field),
      className: "p-1.5 text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100",
    },
    {
      icon: Plus,
      onClick: () => onAdd(field),
      className: "text-xs text-white bg-primary hover:bg-primary/90 p-1.5",
    },
  ];

  return (
    <div
      className={`p-3 border border-ash-150 rounded-lg transition-colors ${
        addedInfo ? "bg-ash-50 hover:bg-ash-150" : "bg-white hover:shadow-sm"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className={`text-sm font-medium text-forest-830 truncate`}>
            {field.label}
          </div>
          {addedInfo && (
            <>
              <div className="text-xs text-ash-400 mt-0.5">in {addedInfo.sectionName}</div>
              {/* {addedInfo.value && (
                <div className="text-xs text-ash-600 mt-1 truncate">{addedInfo.value}</div>
              )} */}
            </>
          )}
          {!addedInfo && listingSectionName && (
            <div className="text-xs text-ash-400 mt-0.5">Section: {listingSectionName}</div>
          )}
        </div>
        {actionButtons.map((button, idx) => {
          const Icon = button.icon;
          return (
            <Button
              key={idx}
              variant="ghost"
              onClick={button.onClick}
              className={button.className}
            >
              <Icon className="w-4 h-4" />
            </Button>
          );
        })}
      </div>
    </div>
  );
};