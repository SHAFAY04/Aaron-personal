import { Edit2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui";
import { PropertyFieldSection } from "@/types";
import SearchHighlight from "./SearchHighlight";

interface TextSectionProps {
  section: PropertyFieldSection;
  isEditing: boolean;
  editTextValue: string;
  onStartEdit: (sectionId: string, content: string) => void;
  onSaveText: (sectionId: string) => void;
  onDeleteSection: (id: string, name: string) => void;
  onTextKeyDown: (e: React.KeyboardEvent) => void;
  onEditTextValueChange: (value: string) => void;
  canEdit: boolean;
  searchQuery?: string;
}

const TextSection = ({
  section,
  isEditing,
  editTextValue,
  onStartEdit,
  onSaveText,
  onDeleteSection,
  onTextKeyDown,
  onEditTextValueChange,
  canEdit,
  searchQuery,
}: TextSectionProps) => {
  const query = searchQuery?.toLowerCase().trim() || "";
  if (query && !(section.textContent ?? "").toLowerCase().includes(query) && !section.name.toLowerCase().includes(query)) {
    return null;
  }

  return (
    <div id={`section-${section.id}`} className="group mt-10">
      <div className="border-t border-ash-150/80 mb-8" />
      <div className="flex justify-between items-center mb-5">
        <div className="flex items-center gap-3">
          <div className="w-1 h-5 rounded-full bg-primary" />
          <h3 className="text-[15px] font-bold text-forest-830 tracking-tight">
            <SearchHighlight text={section.name} query={searchQuery} />
          </h3>
        </div>
        {!isEditing && canEdit && (
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
            <button
              onClick={() => onStartEdit(section.id, section.textContent || "")}
              className="p-1.5 rounded-lg hover:bg-ash-150 transition-colors"
              title="Edit section"
              type="button"
            >
              <Edit2 className="w-3.5 h-3.5 text-forest-420" />
            </button>
            <button
              onClick={() => onDeleteSection(section.id, section.name)}
              className="p-1.5 rounded-lg hover:bg-red-50 transition-colors"
              title="Delete section"
              type="button"
            >
              <Trash2 className="w-3.5 h-3.5 text-danger-600" />
            </button>
          </div>
        )}
      </div>
      <div className="bg-ash-50/50 ring-1 ring-ash-150/60 rounded-xl p-5">
        {isEditing ? (
          <textarea
            value={editTextValue}
            onChange={(e) => onEditTextValueChange(e.target.value)}
            onBlur={() => onSaveText(section.id)}
            onKeyDown={onTextKeyDown}
            className="w-full text-sm text-forest-830 leading-relaxed border border-forest-420/30 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[180px] bg-white transition-all"
            autoFocus
          />
        ) : (
          <p className="text-sm text-forest-830 leading-relaxed whitespace-pre-line">
            {section.textContent}
          </p>
        )}
      </div>
    </div>
  );
};

export default TextSection;
