import { useState } from "react";
import { X, Plus, Sparkles } from "lucide-react";
import { PropertyField } from "@/types";
import { Button, ConfirmDialog } from "@/components/ui";
import { Loader, SearchInput } from "@/components/common";
import { CustomFieldCard } from "@/pages/properties/components";
import { useDeleteCustomField, useGetCustomFieldListing } from "@/modules/property-detail/queries";
import { toast } from "react-toastify";
import { formatLabel } from "@/lib/helper";
import { PropertyViewSectionLabels } from "@/constants/enums";

// Must match the toComparableKey logic in PropertyDetailTab to ensure correct addedInfo lookups
const toCamelCaseKey = (label: string) => {
  const words = label
    .trim()
    .replace(/[^a-zA-Z0-9\s]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return "";
  return words
    .map((word, index) => {
      const normalized = word.toLowerCase();
      if (index === 0) return normalized;
      return normalized.charAt(0).toUpperCase() + normalized.slice(1);
    })
    .join("");
};
const toComparableKey = (raw: string) =>
  toCamelCaseKey(
    String(raw ?? "")
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/[_-]+/g, " "),
  ).toLowerCase();

interface CustomFieldsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onAddField: (field: PropertyField) => void;
  onOpenAddNewFieldForm: () => void;
  existingFieldLocations?: Record<string, { sectionId: string; sectionName: string; value: string }>;
}

export default function CustomFieldsDrawer({
  isOpen,
  onClose,
  onAddField,
  onOpenAddNewFieldForm,
  existingFieldLocations = {},
}: CustomFieldsDrawerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteCustomFieldId, setDeleteCustomFieldId] = useState<number | null>(null);
  
  const { data: customFieldListingData, isPending: isFetchingCustomFieldListing } = useGetCustomFieldListing({
    search: searchQuery,
    page: 1,
    size: 100,
  }, {
    enabled: isOpen,
  });
  const { mutateAsync: deleteCustomFieldAsync, isPending: isDeletingCustomField } =
    useDeleteCustomField();

  const handleClose = () => {
    setSearchQuery("");
    onClose();
  };

  const handleConfirmDelete = () => {
    deleteCustomFieldAsync(deleteCustomFieldId!,{
      onSuccess: () => {        
        toast.success("Custom field deleted successfully.");
        setDeleteCustomFieldId(null);
      },
      onError: () => {
        setDeleteCustomFieldId(null);
      }
    })
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-40" onClick={handleClose} />

      <div className="fixed right-0 top-0 h-full w-96 bg-white shadow-2xl z-50 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-ash-150">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-forest-830">Custom Fields</h3>
          </div>
          <Button variant="ghost" onClick={handleClose} className="p-2 rounded-lg">
            <X className="w-5 h-5 text-forest-420" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          <h4 className="text-sm font-medium text-forest-420 uppercase tracking-wide mb-3">
            Custom Fields
          </h4>

          <div className="mb-4">
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search fields..."
              className="w-full min-w-0"
            />
          </div>

          <div className="space-y-2">
            {isFetchingCustomFieldListing ? <Loader fullScreen={false} className="h-75 w-full" /> : customFieldListingData?.data?.length > 0 ? (
              customFieldListingData?.data?.map((rawField: any) => {
                const fieldLabel = formatLabel(rawField.label ?? rawField.name ?? rawField.keyName ?? "");
                const normalizedField: PropertyField = {
                  name: rawField.name ?? rawField.keyName ?? "",
                  label: fieldLabel,
                  value: "",
                  customFieldId: rawField.customFieldId,
                  reference: null,
                };
                return (
                  <CustomFieldCard
                    key={rawField.customFieldId != null ? `cf-${rawField.customFieldId}` : rawField.name}
                    field={normalizedField}
                    addedInfo={existingFieldLocations[toComparableKey(normalizedField.name)]}
                    listingSectionName={PropertyViewSectionLabels[rawField.section] || "General"}
                    onAdd={onAddField}
                    onDelete={() => setDeleteCustomFieldId(rawField.customFieldId ?? rawField.id ?? null)}
                  />
                );
              })
            ) : (
              <p className="text-center py-8 text-ash-400 text-sm">
                {searchQuery?.length ? `No fields found matching "${searchQuery}"` : "No fields found"}
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-ash-150">
          <Button
            variant="outline"
            onClick={onOpenAddNewFieldForm}
            className="w-full flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add New Field
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={deleteCustomFieldId !== null}
        onOpenChange={(open) => !open && setDeleteCustomFieldId(null)}
        isLoading={isDeletingCustomField}
        title="Delete Custom Field"
        description={`Are you sure you want to delete this custom field from the custom fields listing?`}
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteCustomFieldId(null)}
        variant="danger"
      />
    </>
  );
}