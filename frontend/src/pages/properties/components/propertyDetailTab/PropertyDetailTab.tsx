import { useEffect, useMemo, useState } from "react";
import type { ConflictingField, PropertyField, PropertyFieldSection, TransactionRecord } from "@/types";
import { PropertyViewSectionEnum } from "@/constants/enums";
import { AddCustomFieldDialog, ChainOfTitleDialog, CustomFieldsDrawer, DynamicTableRowDialog, GridSection, TextSection } from "@/pages/properties/components";
import { DynamicTableSection, ChainOfTitleSection } from "./TableSections";
import { Button, ConfirmDialog } from "@/components/ui";
import { useAddCustomField } from "@/modules/property-detail/queries";
import { EMPTY_CHAIN_ROW } from "@/lib/helper";
import { toast } from "react-toastify";
import { Layers } from "lucide-react";
import ReferenceChip from "./ReferenceChip";

const SECTION_TO_CUSTOM_FIELD_ENUM: Partial<Record<string, PropertyViewSectionEnum>> = {
  basicInfo: PropertyViewSectionEnum.basicInfo,
  location: PropertyViewSectionEnum.location,
  lotInformation: PropertyViewSectionEnum.lotInformation,
  zoningInformation: PropertyViewSectionEnum.zoningInformation,
  assessmentAndTaxInformation: PropertyViewSectionEnum.assessmentAndTaxInformation,
  mortgageInformation: PropertyViewSectionEnum.mortgageInformation,
  permittedLandUses: PropertyViewSectionEnum.permittedLandUses,
  developmentControls: PropertyViewSectionEnum.developmentControls,
};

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

const extractCustomFieldId = (response: unknown): number | undefined => {
  const root = response as
    | { id?: unknown; customFieldId?: unknown; data?: unknown }
    | undefined;

  const dataObj = (root?.data ?? {}) as { id?: unknown; customFieldId?: unknown };
  const raw = root?.id ?? root?.customFieldId ?? dataObj.id ?? dataObj.customFieldId;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
};

interface PropertyDetailTabProps {
  sections: PropertyFieldSection[];
  handleSectionAction: (action: {
    type: string;
    sectionId?: string;
    fieldName?: string;
    value?: string;
    field?: PropertyField;
    text?: string;
    row?: TransactionRecord;
    index?: number;
  }) => void;
  customFieldDrawerOpen?: boolean;
  onCustomFieldDrawerOpenChange?: (open: boolean) => void;
  searchQuery?: string;
  conflicts?: ConflictingField[];
  externalDeleteTrigger?: {
    requestId: number;
    type: "field" | "row" | "table";
    sectionId: string;
    fieldName?: string;
    rowIndex?: number;
  } | null;
  onExternalDeleteTriggerHandled?: () => void;
  externalCustomFieldFormTrigger?: {
    requestId: number;
    mode: "add" | "edit";
    sectionId?: string;
    fieldName: string;
    fieldValue?: string;
  } | null;
  onExternalCustomFieldFormTriggerHandled?: () => void;
}

function PropertyDetailTab({
  sections,
  handleSectionAction,
  customFieldDrawerOpen = false,
  onCustomFieldDrawerOpenChange,
  searchQuery = "",
  conflicts = [],
  externalDeleteTrigger,
  onExternalDeleteTriggerHandled,
  externalCustomFieldFormTrigger,
  onExternalCustomFieldFormTriggerHandled,
}: PropertyDetailTabProps) {
  const [editing, setEditing] = useState<{
    type: "field" | "text" | null;
    sectionId?: string;
    fieldName?: string;
    value: string;
  }>({ type: null, value: "" });

  const [dialog, setDialog] = useState<{
    type: "deleteField" | "deleteRow" | "deleteSection" | "chainOfTitle" | "dynamicTableRow" | "customFieldDrawer" | "customFieldForm" | "duplicateField" | null;
    data?: any;
  }>({ type: null });

  const { mutateAsync: addCustomFieldAsync, isPending: isAddCustomFieldPending } = useAddCustomField();
  const query = searchQuery?.toLowerCase().trim() || "";

  const existingFieldLocations = useMemo(() => {
    const map: Record<string, { sectionId: string; sectionName: string; value: string }> = {};

    const registerKey = (
      rawKey: string,
      sectionId: string,
      sectionName: string,
      value: string,
    ) => {
      const normalized = toComparableKey(rawKey);
      if (!normalized) return;
      map[normalized] = { sectionId, sectionName, value };
    };

    sections.forEach((section) => {
      section.fields?.forEach((field) => {
        registerKey(field.name, section.id, section.name, field.value);
        registerKey(field.label, section.id, section.name, field.value);

        if (field.dataPath) {
          const lastPathSegment = field.dataPath.split(".").pop() || "";
          registerKey(lastPathSegment, section.id, section.name, field.value);
          registerKey(field.dataPath, section.id, section.name, field.value);
        }
      });
    });
    return map;
  }, [sections]);

  const availableSections = useMemo(
    () =>
      sections
        .filter((section) => section.type === "grid" && section.source === "core")
        .map((section) => ({ id: section.id, name: section.name })),
    [sections],
  );

  useEffect(() => {
    if (!externalDeleteTrigger) return;

    const targetSection = sections.find(
      (section) =>
        section.id === externalDeleteTrigger.sectionId ||
        section.dataPath === externalDeleteTrigger.sectionId,
    );

    if (!targetSection) {
      toast.error(`No section named "${externalDeleteTrigger.sectionId}" exists in this property.`);
      onExternalDeleteTriggerHandled?.();
      return;
    }

    if (externalDeleteTrigger.type === "field") {
      const wanted = toComparableKey(externalDeleteTrigger.fieldName ?? "");
      const targetField = (targetSection.fields ?? []).find(
        (field) =>
          toComparableKey(field.name) === wanted ||
          toComparableKey(field.label ?? "") === wanted,
      );

      if (!targetField) {
        toast.error(`No field named "${externalDeleteTrigger.fieldName ?? ""}" exists in section "${targetSection.name}".`);
        onExternalDeleteTriggerHandled?.();
        return;
      }

      openDialog("deleteField", {
        sectionId: targetSection.id,
        fieldName: targetField.name,
        fieldLabel: targetField.label ?? targetField.name,
      });
      onExternalDeleteTriggerHandled?.();
      return;
    }

    if (externalDeleteTrigger.type === "row") {
      const rowIndex = externalDeleteTrigger.rowIndex ?? -1;
      openDialog("deleteRow", {
        sectionId: targetSection.id,
        index: rowIndex,
      });
      onExternalDeleteTriggerHandled?.();
      return;
    }

    openDialog("deleteSection", {
      id: targetSection.id,
      name: targetSection.name,
    });
    onExternalDeleteTriggerHandled?.();
  }, [externalDeleteTrigger, onExternalDeleteTriggerHandled, sections]);

  useEffect(() => {
    if (!externalCustomFieldFormTrigger) return;

    const fallbackSection =
      availableSections[0]?.id ??
      sections.find((section) => section.type === "grid")?.id ??
      "";
    const sectionId = externalCustomFieldFormTrigger.sectionId || fallbackSection;

    if (!sectionId) {
      toast.error("No available section found to add a custom field.");
      onExternalCustomFieldFormTriggerHandled?.();
      return;
    }

    if (externalCustomFieldFormTrigger.mode === "add") {
      openDialog("customFieldForm", {
        label: externalCustomFieldFormTrigger.fieldName,
        value: externalCustomFieldFormTrigger.fieldValue ?? "",
        section: sectionId,
        fromListing: false,
      });
      onExternalCustomFieldFormTriggerHandled?.();
      return;
    }

    const wanted = toComparableKey(externalCustomFieldFormTrigger.fieldName);
    const match = sections
      .flatMap((section) =>
        (section.fields ?? []).map((field) => ({ section, field })),
      )
      .find(({ field }) => {
        if (!field.isCustomField) return false;
        return (
          toComparableKey(field.name) === wanted ||
          toComparableKey(field.label ?? "") === wanted
        );
      });

    if (!match) {
      toast.error(
        `No custom field named "${externalCustomFieldFormTrigger.fieldName}" was found.`,
      );
      onExternalCustomFieldFormTriggerHandled?.();
      return;
    }

    openDialog("customFieldForm", {
      label: match.field.label ?? match.field.name,
      value: externalCustomFieldFormTrigger.fieldValue ?? match.field.value ?? "",
      section: match.section.id,
      customFieldId: match.field.customFieldId,
      isCustomField: true,
      fromListing: false,
    });
    onExternalCustomFieldFormTriggerHandled?.();
  }, [availableSections, externalCustomFieldFormTrigger, onExternalCustomFieldFormTriggerHandled, sections]);

  const findDuplicateField = (normalizedKey: string): { location: string; existingValue?: string } | null => {
    const existing = Object.entries(existingFieldLocations).find(([key]) => key === normalizedKey);
    if (existing) {
      return {
        location: existing[1].sectionName,
        existingValue: existing[1].value,
      };
    }

    const conflictCandidates = new Set<string>();

    conflicts.forEach((item) => {
      conflictCandidates.add(toComparableKey(item.field));
      conflictCandidates.add(toComparableKey(item.label));

      const pathSegments = String(item.field ?? "")
        .split(".")
        .filter(Boolean);
      const lastSegment = pathSegments[pathSegments.length - 1] ?? "";
      conflictCandidates.add(toComparableKey(lastSegment));
    });

    if (conflictCandidates.has(normalizedKey)) {
      const matched = conflicts.find((item) => {
        const pathSegments = String(item.field ?? "").split(".").filter(Boolean);
        const lastSegment = pathSegments[pathSegments.length - 1] ?? "";

        return (
          toComparableKey(item.field) === normalizedKey ||
          toComparableKey(item.label) === normalizedKey ||
          toComparableKey(lastSegment) === normalizedKey
        );
      });

      return {
        location: `Conflicts (${matched?.label || "Conflict Field"})`,
      };
    }

    return null;
  };

  const startEditing = (
    type: "field" | "text",
    sectionId: string,
    fieldName?: string,
    value?: string,
  ) => {
    setEditing({ type, sectionId, fieldName, value: value || "" });
  };

  const stopEditing = (save?: boolean) => {
    if (
      save &&
      editing.type === "field" &&
      editing.sectionId &&
      editing.fieldName
    ) {
      handleSectionAction({ type: "editField", sectionId: editing.sectionId, fieldName: editing.fieldName, value: editing.value });
    } else if (save && editing.type === "text" && editing.sectionId) {
      handleSectionAction({ type: "editText", sectionId: editing.sectionId, text: editing.value });
    }
    setEditing({ type: null, value: "" });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && editing.type === "field") stopEditing(true);
    else if (e.key === "Escape") stopEditing(false);
  };

  const openDialog = (type: any, data?: any) => setDialog({ type, data });
  const closeDialog = () => {
    onCustomFieldDrawerOpenChange(false);
    setDialog({ type: null });
  };

  const handleSaveChainOfTitle = (
    sectionId: string,
    row: TransactionRecord,
    mode: "add" | "edit",
    index?: number,
  ) => {
    if (mode === "edit" && index !== undefined) {
      handleSectionAction({ type: "editTableRow", sectionId, row, index });
    } else {
      handleSectionAction({ type: "addTableRow", sectionId, row });
    }
    closeDialog();
  };

  const stripRootPrefix = (name: string, root: string) => {
    const prefix = `${root} - `;
    return name.startsWith(prefix) ? name.slice(prefix.length) : name;
  };

  const renderSectionNode = (
    section: PropertyFieldSection,
    options?: { withinSourceGroup?: boolean; showChevronPrefix?: boolean; hideSectionHeader?: boolean },
  ) => {
    if (section.type === "grid") {
      return (
        <GridSection
          key={section.id}
          section={section}
          editingField={
            editing.type === "field"
              ? { section: editing.sectionId || "", field: editing.fieldName || "" }
              : null
          }
          editValue={editing.value}
          onStartEdit={(sectionId, fieldName, currentValue) =>
            startEditing("field", sectionId, fieldName, currentValue)
          }
          onSaveEdit={() => stopEditing(true)}
          onDeleteField={(sectionId, fieldName, fieldLabel) =>
            openDialog("deleteField", { sectionId, fieldName, fieldLabel })
          }
          onKeyDown={(e) => handleKeyDown(e)}
          onEditValueChange={(val) =>
            setEditing((prev) => ({ ...prev, value: val }))
          }
          searchQuery={searchQuery}
          withinSourceGroup={Boolean(options?.withinSourceGroup)}
          showChevronPrefix={Boolean(options?.showChevronPrefix)}
          hideSectionHeader={Boolean(options?.hideSectionHeader)}
        />
      );
    }

    if (section.type === "text") {
      return (
        <TextSection
          key={section.id}
          section={section}
          isEditing={editing.type === "text" && editing.sectionId === section.id}
          editTextValue={editing.value}
          onStartEdit={(sectionId, content) =>
            startEditing("text", sectionId, undefined, content)
          }
          onSaveText={() => stopEditing(true)}
          onDeleteSection={(id, name) => openDialog("deleteSection", { id, name })}
          onTextKeyDown={handleKeyDown}
          onEditTextValueChange={(val) =>
            setEditing((prev) => ({ ...prev, value: val }))
          }
          canEdit={true}
          searchQuery={searchQuery}
        />
      );
    }

    const isChainSection = section.name.toLowerCase().includes("chain of title");
    if (isChainSection) {
      return (
        <ChainOfTitleSection
          key={section.id}
          section={section}
          query={query}
          onDeleteSection={(sectionId) => {
            handleSectionAction({ type: "deleteSection", sectionId });
          }}
          onOpenDialog={openDialog}
          withinSourceGroup={Boolean(options?.withinSourceGroup)}
          showChevronPrefix={Boolean(options?.showChevronPrefix)}
          hideSectionHeader={Boolean(options?.hideSectionHeader)}
        />
      );
    }

    return (
      <DynamicTableSection
        key={section.id}
        section={section}
        query={query}
        onDeleteSection={(sectionId) => {
          handleSectionAction({ type: "deleteSection", sectionId });
        }}
        onOpenDialog={openDialog}
        withinSourceGroup={Boolean(options?.withinSourceGroup)}
        showChevronPrefix={Boolean(options?.showChevronPrefix)}
        hideSectionHeader={Boolean(options?.hideSectionHeader)}
      />
    );
  };

  const sectionHasSearchMatch = (section: PropertyFieldSection, normalizedQuery: string) => {
    if (!normalizedQuery) return true;

    if (section.name.toLowerCase().includes(normalizedQuery)) return true;

    if (section.type === "grid") {
      return Boolean(
        section.fields?.some(
          (field) =>
            field.label.toLowerCase().includes(normalizedQuery) ||
            field.name.toLowerCase().includes(normalizedQuery) ||
            (field.value ?? "").toLowerCase().includes(normalizedQuery),
        ),
      );
    }

    if (section.type === "text") {
      return (section.textContent ?? "").toLowerCase().includes(normalizedQuery);
    }

    const rows = Array.isArray(section.tableData) ? section.tableData : [];
    return rows.some((row) =>
      Object.values(row as Record<string, unknown>).some((value) =>
        String(value ?? "").toLowerCase().includes(normalizedQuery),
      ),
    );
  };

  const renderedSections = (() => {
    const nodes: React.ReactNode[] = [];

    for (let i = 0; i < sections.length; i++) {
      const section = sections[i];

      if (section.source !== "core" && section.sourceGroupName) {
        const groupSections: PropertyFieldSection[] = [section];
        let j = i + 1;

        while (j < sections.length) {
          const next = sections[j];
          if (next.source !== section.source || next.sourceGroupName) break;
          groupSections.push(next);
          j += 1;
        }

        const visibleGroupSections = query
          ? groupSections.filter((groupSection) => sectionHasSearchMatch(groupSection, query))
          : groupSections;

        if (visibleGroupSections.length === 0) {
          i = j - 1;
          continue;
        }

        nodes.push(
          <div key={`source-group-${section.id}`} className="mb-8 border-b border-ash-150 pb-8">
            {section.sourceDisplayName && (
              <h2 className="text-lg font-bold text-forest-830 mb-3">
                {section.sourceDisplayName}
              </h2>
            )}
            <div className="rounded-xl border border-ash-150 bg-ash-50/20 p-4 pt-2">
              <div className="flex items-center gap-2 my-4">
                <Layers className="w-4 h-4 text-forest-420" />
                <h3 className="text-lg font-semibold text-forest-830">
                  {section.sourceGroupName}
                </h3>
                <ReferenceChip
                  label={section.sourceGroupReference?.chip}
                  link={section.sourceGroupReference?.link}
                  isRoot
                />
              </div>

              {visibleGroupSections.map((groupSection, idx) => {
                const isOriginalRootSection = groupSection.id === groupSections[0]?.id;
                const normalizedName = idx === 0
                  ? groupSection.name
                  : stripRootPrefix(groupSection.name, section.sourceGroupName || "");
                const normalizedSection: PropertyFieldSection = {
                  ...groupSection,
                  name: normalizedName,
                  sourceDisplayName: undefined,
                  sourceGroupName: undefined,
                  sourceGroupReference: undefined,
                };

                return (
                  <div key={groupSection.id} className={idx > 0 ? "mt-2" : ""}>
                    {renderSectionNode(normalizedSection, {
                      withinSourceGroup: true,
                      showChevronPrefix: !isOriginalRootSection,
                      hideSectionHeader: isOriginalRootSection,
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        );

        i = j - 1;
        continue;
      }

      nodes.push(renderSectionNode(section));
    }

    return nodes;
  })();

  return (
    <>
      {query && (
        <div className="px-6 py-3 bg-amber-50/40 border-b border-amber-100">
          <p className="text-xs text-amber-700 font-medium">
            Showing results for "{searchQuery}"
          </p>
        </div>
      )}

      <div className="p-6">
        {renderedSections}
      </div>

      <ConfirmDialog
        open={dialog.type === "deleteField"}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
        title="Delete Field"
        description={`Are you sure you want to delete "${dialog.data?.fieldLabel}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={() => {
          handleSectionAction({
            type: "deleteField",
            sectionId: dialog.data?.sectionId,
            fieldName: dialog.data?.fieldName,
          });
          closeDialog();
        }}
        onCancel={closeDialog}
        variant="danger"
      />

      <ConfirmDialog
        open={dialog.type === "deleteRow"}
        onOpenChange={closeDialog}
        title="Delete Row"
        description="Are you sure you want to delete this row? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={() => {
          const { sectionId, index } = dialog.data;
          handleSectionAction({ type: "deleteTableRow", sectionId, index });
          closeDialog();
        }}
        onCancel={closeDialog}
        variant="danger"
      />

      <ConfirmDialog
        open={dialog.type === "deleteSection"}
        onOpenChange={closeDialog}
        title="Delete Section"
        description={`Are you sure you want to delete the "${dialog.data?.name}" section? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={() => {
          handleSectionAction({ type: "deleteSection", sectionId: dialog.data?.id });
          closeDialog();
        }}
        onCancel={closeDialog}
        variant="danger"
      />

      {dialog.type === "chainOfTitle" && (
        <ChainOfTitleDialog
          open={true}
          onOpenChange={closeDialog}
          mode={dialog.data?.mode ?? "add"}
          rowData={dialog.data?.row ?? EMPTY_CHAIN_ROW}
          onSave={(row) => {
            handleSaveChainOfTitle(
              dialog.data.sectionId,
              row,
              dialog.data.mode,
              dialog.data.index,
            );
          }}
        />
      )}

      {dialog.type === "dynamicTableRow" && (
        <DynamicTableRowDialog
          open={true}
          onOpenChange={closeDialog}
          mode={dialog.data?.mode ?? "add"}
          rowData={dialog.data?.row ?? {}}
          columns={dialog.data?.columns ?? []}
          sectionName={dialog.data?.sectionName}
          onSave={(row) => {
            handleSaveChainOfTitle(
              dialog.data.sectionId,
              row as unknown as TransactionRecord,
              dialog.data.mode,
              dialog.data.index,
            );
          }}
        />
      )}

      <CustomFieldsDrawer
        isOpen={customFieldDrawerOpen}
        onClose={closeDialog}
        existingFieldLocations={existingFieldLocations}
        onAddField={(field) => {
          const normalizedComparableName = toComparableKey(field.name || field.label);
          const duplicate = findDuplicateField(normalizedComparableName);
          if (duplicate) {
            openDialog("duplicateField", {
              location: duplicate.location,
              existingValue: duplicate.existingValue,
              label: field.label,
            });
            return;
          }

          openDialog("customFieldForm", {
            label: field.label,
            value: "",
            section: availableSections[0]?.id ?? "",
            customFieldId: field.customFieldId,
            isCustomField: true,
            fromListing: true,
          });
        }}
        onOpenAddNewFieldForm={() =>
          openDialog("customFieldForm", { label: "", value: "", section: availableSections[0]?.id ?? "", fromListing: false })
        }
      />

      {dialog.type === "customFieldForm" && (
        <AddCustomFieldDialog
          isOpen={true}
          isLoading={isAddCustomFieldPending}
          onClose={closeDialog}
          onSave={async (formData) => {
            const { label, value, section } = formData;
            if (!label.trim() || !section) return;

            const normalizedName = toCamelCaseKey(label);
            const normalizedComparableName = toComparableKey(normalizedName);
            if (!normalizedName) {
              toast.error("Please enter a valid field name.");
              return;
            }

            const duplicate = findDuplicateField(normalizedComparableName);
            if (duplicate) {
              openDialog("duplicateField", {
                location: duplicate.location,
                existingValue: duplicate.existingValue,
                label: label.trim(),
              });
              return;
            }

            let customFieldId = formData.customFieldId;
            if (!customFieldId && !dialog.data?.fromListing) {
              const targetSection = sections.find((item) => item.id === section);
              const sectionEnum = targetSection?.dataPath
                ? SECTION_TO_CUSTOM_FIELD_ENUM[targetSection.dataPath]
                : undefined;
              try {
                const response = await addCustomFieldAsync({
                  keyName: normalizedName,
                  section: sectionEnum,
                });
                customFieldId = extractCustomFieldId(response);
              } catch {
                return;
              }
            }

            const newField: PropertyField = {
              name: normalizedName,
              label: label.trim(),
              value: value.trim(),
              originalRawValue: value.trim(),
              editable: true,
              customFieldId,
              isCustomField: true,
              isModified: false,
              reference: { chip: "Custom", link: null, mediaId: null },
              originalReference: { chip: "Custom", link: null, mediaId: null },
            };

            handleSectionAction({ type: "addField", sectionId: section, field: newField });
            onCustomFieldDrawerOpenChange?.(false);
            setDialog({ type: null });
          }}
          customFieldData={dialog.data}
          availableSections={availableSections}
        />
      )}

      <ConfirmDialog
        open={dialog.type === "duplicateField"}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
        title="Duplicate Field"
        description={
          dialog.data?.existingValue
            ? `\"${dialog.data?.label}\" already exists in ${dialog.data?.location} with value \"${dialog.data?.existingValue}\".`
            : `\"${dialog.data?.label}\" already exists in ${dialog.data?.location}.`
        }
        confirmText="OK"
        cancelText="Cancel"
        onConfirm={closeDialog}
        onCancel={closeDialog}
      />
    </>
  );
}

export default PropertyDetailTab;
