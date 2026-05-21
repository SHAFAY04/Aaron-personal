import { PropertyFieldSection } from "@/types";
import { FieldCard } from "@/pages/properties/components";
import { getFieldSpan } from "./FieldCard";
import SearchHighlight from "./SearchHighlight";
import { ChevronRight, Info, Layers, LinkIcon } from "lucide-react";
import ReferenceChip from "./ReferenceChip";

interface GridSectionProps {
  section: PropertyFieldSection;
  editingField: { section: string; field: string } | null;
  editValue: string;
  onStartEdit: (sectionId: string, fieldName: string, currentValue: string) => void;
  onSaveEdit: (sectionId: string, fieldName: string) => void;
  onDeleteField: (section: string, field: string, label: string) => void;
  onKeyDown: (e: React.KeyboardEvent, sectionId: string, fieldName: string) => void;
  onEditValueChange: (value: string) => void;
  searchQuery?: string;
  withinSourceGroup?: boolean;
  showChevronPrefix?: boolean;
  hideSectionHeader?: boolean;
}

const SPAN_CLASS: Record<number, string> = {
  1: "",
  2: "sm:col-span-2",
};

const GridSection = ({
  section,
  editingField,
  editValue,
  onStartEdit,
  onSaveEdit,
  onDeleteField,
  onKeyDown,
  onEditValueChange,
  searchQuery,
  withinSourceGroup = false,
  showChevronPrefix = false,
  hideSectionHeader = false,
}: GridSectionProps) => {
  const query = searchQuery?.toLowerCase().trim() || "";
  const sectionMatches = !!query && section.name.toLowerCase().includes(query);

  const filteredFields = sectionMatches
    ? section.fields
    : query
      ? section.fields?.filter(
        (f) =>
          f.label.toLowerCase().includes(query) ||
          f.name.toLowerCase().includes(query) ||
          (f.value ?? "").toLowerCase().includes(query)
      )
      : section.fields;

  if (query && !sectionMatches && (!filteredFields || filteredFields.length === 0)) return null;

  return (
    <div
      id={`section-${section.id}`}
      className={withinSourceGroup ? "mb-6 last:mb-0" : "mb-8 border-b border-ash-150 pb-8"}
    >
      {/* Main heading: sourceDisplayName */}
      {section.sourceDisplayName && (
        <h2 className="text-lg font-bold text-forest-830 mb-3">
          {section.sourceDisplayName}
        </h2>
      )}

      {section.sourceGroupName && (
        <div className="flex items-center gap-2 mb-3">
          <Layers className="w-4 h-4 text-forest-420" />
          <h3 className="text-lg font-semibold text-forest-830">
            <SearchHighlight text={section.sourceGroupName} query={searchQuery} />
          </h3>
          <ReferenceChip
            label={section.sourceGroupReference?.chip}
            link={section.sourceGroupReference?.link}
            isRoot
          />
        </div>
      )}

      {!hideSectionHeader && (
        <div className="flex items-center gap-3 mt-8 mb-3">
          {showChevronPrefix && <ChevronRight className="w-4 h-4 text-forest-420" />}
          {!showChevronPrefix && <div className="w-1 h-5 rounded-full bg-primary" />}
          <h3 className="text-[15px] font-bold text-forest-830 tracking-tight">
            <SearchHighlight text={section.name} query={searchQuery} />
          </h3>
          {section.reference?.link && (
            <a
              href={section.reference.link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-forest-420 hover:text-primary transition-colors"
            >
              <LinkIcon className="w-4 h-4" />
            </a>
          )}
          <ReferenceChip label={section.reference?.chip} link={section.reference?.link} isRoot />
          <span className="text-xs text-forest-420 font-medium">
            {filteredFields?.length ?? 0} fields
          </span>
        </div>
      )}

      {section.hint && (
        <div className="flex items-start gap-2.5 mb-4 px-3.5 py-2.5 rounded-lg bg-sky-50/60 ring-1 ring-sky-200/50">
          <Info className="w-4 h-4 text-sky-500 mt-0.5 shrink-0" />
          <p className="text-[12.5px] text-sky-700 leading-relaxed">{section.hint}</p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {filteredFields?.map((field) => {
          const span = getFieldSpan(field.value);
          return (
            <div key={field.name} className={`${SPAN_CLASS[span]} h-full`}>
              <FieldCard
                label={field.label}
                value={field.value}
                rawValue={field.originalRawValue}
                valueType={field.displayAsList ? "array-string" : "scalar"}
                variant={field.displayAsList || span > 1 ? "list" : undefined}
                isEditing={editingField?.section === section.id && editingField?.field === field.name}
                editValue={editValue}
                editable={field.editable !== false}
                onEdit={() => onStartEdit(section.id, field.name, field.value)}
                onDelete={() => onDeleteField(section.id, field.name, field.label)}
                onSave={() => onSaveEdit(section.id, field.name)}
                onKeyDown={(e) => onKeyDown(e, section.id, field.name)}
                onEditValueChange={onEditValueChange}
                searchQuery={searchQuery}
                statusChip={field.isModified ? "Modified" : field.isCustomField ? "Custom" : undefined}
                sourceChip={!field.isCustomField && !field.isModified ? field.reference?.chip : undefined}
                referenceLink={field.isModified ? undefined : field.reference?.link}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default GridSection;
