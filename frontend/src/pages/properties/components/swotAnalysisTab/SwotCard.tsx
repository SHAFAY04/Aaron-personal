import { Plus, Edit2, Trash2 } from "lucide-react";
import {Button} from "@/components/ui";
import { SWOTAnalysis, SWOTItem } from "@/types";

interface SwotCardProps {
  sectionKey: keyof SWOTAnalysis;
  label: string;
  icon: string;
  bgColor: string;
  accentColor: string;
  items: SWOTItem[];
  editingItem: { section: keyof SWOTAnalysis; id: string } | null;
  editValue: string;
  addingToSection: keyof SWOTAnalysis | null;
  newItemText: string;
  onStartEdit: (section: keyof SWOTAnalysis, item: SWOTItem) => void;
  onSaveEdit: (section: keyof SWOTAnalysis, itemId: string) => void;
  onCancelEdit: () => void;
  onDeleteItem: (section: keyof SWOTAnalysis, itemId: string) => void;
  onRequestDelete?: (section: keyof SWOTAnalysis, itemId: string) => void;
  onStartAdd: (section: keyof SWOTAnalysis) => void;
  onAddItem: (section: keyof SWOTAnalysis) => void;
  onCancelAdd: () => void;
  setEditValue: (value: string) => void;
  setNewItemText: (value: string) => void;
  maxItems?: number;
  maxLength?: number;

}

const SwotCard = ({
  sectionKey,
  label,
  icon,
  bgColor,
  accentColor,
  items,
  editingItem,
  editValue,
  addingToSection,
  newItemText,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onDeleteItem,
  onRequestDelete,
  onStartAdd,
  onAddItem,
  onCancelAdd,
  setEditValue,
  setNewItemText,
  maxItems = 10,
  maxLength = 250,
}: SwotCardProps) => {
  const isAtItemLimit = items.length >= maxItems;

  return (
    <div className={`border-2 ${accentColor} rounded-lg p-6 ${bgColor} relative overflow-hidden`}>
      <div className="relative z-10">
        <div className="flex items-center gap-3 my-5">
          <span className="text-2xl">{icon}</span>
          <div>
            <h4 className="text-base font-bold text-forest-830">{label}</h4>
            <p className="text-xs text-forest-420 font-medium">
              {items.length} item{items.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        <ul className="space-y-3 mb-4">
          {items.map((item) => {
            const isEditing = editingItem?.section === sectionKey && editingItem?.id === item.id;

            return (
              <li
                key={item.id}
                className="group flex items-start h-full gap-3 p-3 bg-white rounded-lg border transition-colors border-transparent hover:border-ash-200"
              >
                {isEditing ? (
                  <div className="flex-1 flex flex-col gap-1">
                    <textarea
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={() => onSaveEdit(sectionKey, item.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          onSaveEdit(sectionKey, item.id);
                        }
                        if (e.key === "Escape") onCancelEdit();
                      }}
                      className="w-full text-sm text-forest-830 border border-forest-420 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-forest-420 resize-none overflow-auto min-h-20 max-h-37.5"
                      maxLength={maxLength}
                      autoFocus
                    />
                    <span className="text-[10px] text-forest-420 text-right">
                      {editValue.length}/{maxLength}
                    </span>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-3 group">
                    <div className="flex-1 min-w-0">
                      <span className="text-sm text-forest-830 break-words whitespace-pre-wrap min-w-0 block">
                        {item.text}
                      </span>
                    </div>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 ml-0 sm:ml-2 self-end sm:self-auto">
                      <Button variant="ghost" onClick={() => onStartEdit(sectionKey, item)} className="p-1 rounded">
                        <Edit2 className="w-3.5 h-3.5 text-forest-420" />
                      </Button>
                      <Button variant="ghost" onClick={() => (onRequestDelete ?? onDeleteItem)(sectionKey, item.id)} className="p-1 rounded">
                        <Trash2 className="w-3.5 h-3.5 text-danger-600" />
                      </Button>
                    </div>
                  </div>
                )}

              </li>
            );
          })}
        </ul>

        {addingToSection === sectionKey ? (
          <div className="mt-3 p-3 bg-white rounded-lg border border-forest-420 space-y-2">
            <textarea
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              onBlur={() => {
                if (!newItemText.trim()) onCancelAdd();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  onAddItem(sectionKey);
                }
                if (e.key === "Escape") onCancelAdd();
              }}
              placeholder="Enter new item..."
              className="w-full text-sm text-forest-830 border border-ash-200 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-forest-420/30 resize-none overflow-auto min-h-17.5 max-h-32.5"
              maxLength={maxLength}
              autoFocus
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-forest-420">{newItemText.length}/{maxLength}</span>
              <Button
                onClick={() => onAddItem(sectionKey)}
                size="sm"
                className="px-3"
                disabled={isAtItemLimit || !newItemText.trim()}
              >
                Add
              </Button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => onStartAdd(sectionKey)}
            disabled={isAtItemLimit}
            className="flex cursor-pointer disabled:cursor-not-allowed items-center gap-2 text-sm font-medium text-forest-420 hover:text-forest-830 transition-colors mt-3 p-2 hover:bg-white rounded-lg w-full justify-center border border-dashed border-forest-420 hover:border-forest-830"
          >
            <Plus className="w-4 h-4" />
            <span>Add item</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default SwotCard;