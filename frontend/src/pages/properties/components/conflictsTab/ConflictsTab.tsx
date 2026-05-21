import { useEffect, useMemo, useState } from "react";
import { ConflictingField, ConflictSource, TransactionRecord } from "@/types";
import { Button, ConfirmDialog } from "@/components/ui";
import { EMPTY_CHAIN_ROW, hasMeaningfulChainRow, humanizeKey } from "@/lib/helper";
import { ChainOfTitleDialog } from "@/pages/properties/components";
import ConflictValueCard from "./ConflictValueCard";
import { CheckCircle2, Trash2 } from "lucide-react";

type ChainDialogState = {
  open: boolean;
  fieldName: string;
  source: ConflictSource;
  mode: "add" | "edit";
  rowIndex: number | null;
  rowData: TransactionRecord;
};

type ConflictSourceOption = {
  source: ConflictSource;
  title: string;
  value: string | TransactionRecord[] | null;
  tag?: string;
  referenceLink?: string;
};

type ChainDeleteDialogState = {
  open: boolean;
  fieldName: string;
  source: ConflictSource;
  rowIndex: number;
};

type DiscardDialogState = {
  open: boolean;
  fieldName: string | null;
};

interface ConflictsTabProps {
  conflicts: ConflictingField[];
  onSelectValue: (fieldName: string, source: ConflictSource, editedValue?: string | TransactionRecord[]) => void;
  onConflictValueChange?: (fieldName: string, source: ConflictSource, value?: string | TransactionRecord[]) => void;
  onDiscardValue: (fieldName: string) => void;
  onDiscardAllValues: () => void;
  /** When set, externally triggers the discard confirm dialog. fieldName=null means discard all. */
  externalDiscardTrigger?: { fieldName: string | null } | null;
  /** Called immediately after the dialog has been opened so the parent can reset the trigger. */
  onExternalDiscardTriggerHandled?: () => void;
}

const normalizeConflictSource = (source: string) =>
  String(source ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "source";

const asStringOrEmpty = (value: unknown) => (value == null ? "" : String(value));

const SOURCE_DISPLAY_RANK: Record<string, number> = {
  database: 0,
  web: 1,
  document: 2,
};

const getSourceRank = (sourceName: string, fallbackIndex: number) => {
  const normalized = normalizeConflictSource(sourceName);
  if (normalized in SOURCE_DISPLAY_RANK) return SOURCE_DISPLAY_RANK[normalized];
  return 100 + fallbackIndex;
};

const sortSourcesByDisplayOrder = <T extends { source: string }>(items: T[]): T[] =>
  items
    .map((item, index) => ({ item, rank: getSourceRank(item.source, index), index }))
    .sort((a, b) => (a.rank - b.rank) || (a.index - b.index))
    .map(({ item }) => item);

function ConflictsTab({
  conflicts,
  onSelectValue,
  onConflictValueChange,
  onDiscardValue,
  onDiscardAllValues,
  externalDiscardTrigger,
  onExternalDiscardTriggerHandled,
}: ConflictsTabProps) {
  const fieldConflicts = useMemo(
    () => (conflicts ?? []).filter((conflict) => normalizeConflictSource(conflict.field) !== "chainoftitle" && !conflict.isResolved),
    [conflicts],
  );


  const buildConflictSources = (conflict: ConflictingField): ConflictSourceOption[] => {
    if (conflict.sources?.length) {
      const mapped = conflict.sources.map((src, index) => ({
        source: src.source || normalizeConflictSource(src.label || `source_${index + 1}`),
        title: src.label || src.source || `Source ${index + 1}`,
        value: src.value ?? null,
        tag: src.tag || src.reference?.chip || src.label,
        referenceLink: src.reference?.link || undefined,
      }));
      return sortSourcesByDisplayOrder(mapped);
    }

    const defaults: ConflictSourceOption[] = [
      {
        source: "database",
        title: "Database",
        value: conflict.database,
        tag: "Database",
      },
      {
        source: "web",
        title: "Web",
        value: conflict.web,
        tag: "Web",
      },
      ...(conflict.document !== undefined
        ? [
          {
            source: "document",
            title: "Document",
            value: conflict.document,
            tag: "Document",
          },
        ]
        : []),
    ];
    return sortSourcesByDisplayOrder(defaults);
  };

  const chainConflict = useMemo(
    () => (conflicts ?? []).find((conflict) => normalizeConflictSource(conflict.field) === "chainoftitle" && !conflict.isResolved),
    [conflicts],
  );

  const chainSources = useMemo(() => {
    if (!chainConflict) return [] as ConflictSourceOption[];
    return buildConflictSources(chainConflict).filter((src) => Array.isArray(src.value));
  }, [chainConflict]);

  const visibleChainSources = useMemo(() => {
    return chainSources.filter((src) => {
      if (!Array.isArray(src.value)) return false;
      return (src.value as TransactionRecord[]).some((row) => hasMeaningfulChainRow(row));
    });
  }, [chainSources]);

  const shouldShowChainConflict = Boolean(chainConflict) && visibleChainSources.length > 0;

  const totalConflictsRemaining = useMemo(() => {
    const unresolved = (conflicts ?? []).filter((conflict) => !conflict.isResolved);
    const unresolvedCount = unresolved.length;
    if (!chainConflict) return unresolvedCount;

    // If the only unresolved chain conflict has no meaningful rows, suppress it from the count.
    const hasUnresolvedChain = unresolved.some((conflict) => normalizeConflictSource(conflict.field) === "chainoftitle");
    return hasUnresolvedChain && !shouldShowChainConflict ? unresolvedCount - 1 : unresolvedCount;
  }, [conflicts, chainConflict, shouldShowChainConflict]);

  const [selectedByField, setSelectedByField] = useState<Record<string, ConflictSource>>({});
  const [editedTextBySource, setEditedTextBySource] = useState<Record<string, string>>({});
  const [editingTextBySource, setEditingTextBySource] = useState<Record<string, boolean>>({});
  const [chainRowsBySource, setChainRowsBySource] = useState<Record<string, TransactionRecord[]>>({});
  const [modifiedBySource, setModifiedBySource] = useState<Record<string, boolean>>({});
  const [chainDialog, setChainDialog] = useState<ChainDialogState>({
    open: false,
    fieldName: "",
    source: "",
    mode: "add",
    rowIndex: null,
    rowData: EMPTY_CHAIN_ROW,
  });
  const [chainDeleteDialog, setChainDeleteDialog] = useState<ChainDeleteDialogState>({
    open: false,
    fieldName: "",
    source: "",
    rowIndex: -1,
  });
  const [discardDialog, setDiscardDialog] = useState<DiscardDialogState>({
    open: false,
    fieldName: null,
  });

  // Open the discard dialog when an external trigger arrives (e.g. from the copilot).
  useEffect(() => {
    if (externalDiscardTrigger != null) {
      openDiscardDialog(externalDiscardTrigger.fieldName);
      onExternalDiscardTriggerHandled?.();
    }
    // openDiscardDialog is stable (defined below but hoisted by JS); safe to omit from deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalDiscardTrigger]);

  const sourceKey = (fieldName: string, source: string) => `${fieldName}::${source}`;

  useEffect(() => {
    const nextSelected: Record<string, ConflictSource> = {};
    const nextEdited: Record<string, string> = {};
    const nextChainRows: Record<string, TransactionRecord[]> = {};

    (conflicts ?? []).forEach((conflict) => {
      const sources = buildConflictSources(conflict);
      const selected = conflict.selected || sources[0]?.source;
      if (selected) {
        nextSelected[conflict.field] = selected;
      }

      sources.forEach((src) => {
        const key = sourceKey(conflict.field, src.source);
        if (Array.isArray(src.value)) {
          nextChainRows[key] = src.value as TransactionRecord[];
          return;
        }
        nextEdited[key] = asStringOrEmpty(src.value);
      });
    });

    setSelectedByField(nextSelected);
    setEditedTextBySource(nextEdited);
    setChainRowsBySource(nextChainRows);
    setEditingTextBySource({});
    // modifiedBySource is intentionally NOT reset here — it tracks local edit state
    // that should persist through the current session on this tab
  }, [conflicts]);

  const resolveFieldConflict = (conflict: ConflictingField) => {
    const selectedSource = selectedByField[conflict.field];
    if (!selectedSource) return;

    const key = sourceKey(conflict.field, selectedSource);
    const source = buildConflictSources(conflict).find((item) => item.source === selectedSource);

    if (source && Array.isArray(source.value)) {
      onSelectValue(conflict.field, selectedSource, chainRowsBySource[key] ?? (source.value as TransactionRecord[]));
      return;
    }

    if (modifiedBySource[key]) {
      onSelectValue(conflict.field, selectedSource, editedTextBySource[key] ?? "");
      return;
    }

    onSelectValue(conflict.field, selectedSource);
  };

  const resolveAll = () => {
    fieldConflicts.forEach(resolveFieldConflict);

    if (shouldShowChainConflict && chainConflict) {
      resolveFieldConflict(chainConflict);
    }
  };

  const handleSaveChainRow = (row: TransactionRecord) => {
    const key = sourceKey(chainDialog.fieldName, chainDialog.source);
    setChainRowsBySource((prev) => {
      const current = [...(prev[key] ?? [])];
      if (chainDialog.mode === "add") {
        current.push(row);
      } else if (chainDialog.rowIndex != null) {
        current[chainDialog.rowIndex] = row;
      }

      onConflictValueChange?.(chainDialog.fieldName, chainDialog.source, current);
      return { ...prev, [key]: current };
    });

    setModifiedBySource((prev) => ({ ...prev, [key]: true }));
    setChainDialog((prev) => ({ ...prev, open: false }));
  };

  const handleDeleteChainRow = () => {
    if (!chainDeleteDialog.open || chainDeleteDialog.rowIndex < 0) return;

    const key = sourceKey(chainDeleteDialog.fieldName, chainDeleteDialog.source);
    const currentRows = [...(chainRowsBySource[key] ?? [])];
    if (chainDeleteDialog.rowIndex >= currentRows.length) {
      setChainDeleteDialog({ open: false, fieldName: "", source: "", rowIndex: -1 });
      return;
    }

    currentRows.splice(chainDeleteDialog.rowIndex, 1);
    setChainRowsBySource((prev) => ({ ...prev, [key]: currentRows }));
    setModifiedBySource((prev) => ({ ...prev, [key]: true }));
    onConflictValueChange?.(chainDeleteDialog.fieldName, chainDeleteDialog.source, currentRows);

    setChainDeleteDialog({ open: false, fieldName: "", source: "", rowIndex: -1 });
  };

  const openDiscardDialog = (fieldName: string | null) => {
    setDiscardDialog({ open: true, fieldName });
  };

  const closeDiscardDialog = () => {
    setDiscardDialog({ open: false, fieldName: null });
  };

  const clearLocalStateForField = (fieldName: string) => {
    const fieldPrefix = `${fieldName}::`;

    setSelectedByField((prev) => {
      const next = { ...prev };
      delete next[fieldName];
      return next;
    });
    setEditedTextBySource((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => !key.startsWith(fieldPrefix))));
    setEditingTextBySource((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => !key.startsWith(fieldPrefix))));
    setChainRowsBySource((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => !key.startsWith(fieldPrefix))));
    setModifiedBySource((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => !key.startsWith(fieldPrefix))));

    setChainDialog((prev) =>
      prev.fieldName === fieldName
        ? {
          ...prev,
          open: false,
          fieldName: "",
          source: "",
          rowIndex: null,
          mode: "add",
          rowData: EMPTY_CHAIN_ROW,
        }
        : prev,
    );

    setChainDeleteDialog((prev) =>
      prev.fieldName === fieldName
        ? { open: false, fieldName: "", source: "", rowIndex: -1 }
        : prev,
    );
  };

  const handleConfirmDiscard = () => {
    if (discardDialog.fieldName) {
      onDiscardValue(discardDialog.fieldName);
      clearLocalStateForField(discardDialog.fieldName);
      closeDiscardDialog();
      return;
    }

    onDiscardAllValues();
    setSelectedByField({});
    setEditedTextBySource({});
    setEditingTextBySource({});
    setChainRowsBySource({});
    setModifiedBySource({});
    setChainDialog({
      open: false,
      fieldName: "",
      source: "",
      mode: "add",
      rowIndex: null,
      rowData: EMPTY_CHAIN_ROW,
    });
    setChainDeleteDialog({ open: false, fieldName: "", source: "", rowIndex: -1 });
    closeDiscardDialog();
  };

  return (
    <div className="p-6">
      {totalConflictsRemaining > 0 ? (
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-forest-830">Data Conflicts</h3>
            <p className="text-sm text-forest-420 mt-1">{totalConflictsRemaining} conflicts remaining</p>
          </div>
          <div className="flex items-center gap-2">
            <Button icon={Trash2} variant="outline" className="px-4 text-danger-600 border border-danger-600 hover:bg-danger-100" onClick={() => openDiscardDialog(null)} disabled={totalConflictsRemaining === 0}>
              Discard All
            </Button>
            <Button variant="primary" onClick={resolveAll} disabled={totalConflictsRemaining === 0}>
              Resolve All
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <CheckCircle2 className="w-16 h-16 text-primary mb-4" />
          <h3 className="text-lg font-semibold text-forest-830 mb-2">No Conflicts Found</h3>
          <p className="text-sm text-forest-420">All property data matches across sources.</p>
        </div>
      )
      }

      {fieldConflicts.length > 0 && (
        <div className="space-y-6">
          {fieldConflicts.map((conflict) => {
            const sources = buildConflictSources(conflict);

            return (
              <div key={conflict.field} className="bg-white border border-forest-150 rounded-lg p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h4 className="text-base font-semibold text-forest-830">{conflict.label || humanizeKey(conflict.field)}</h4>
                    <p className="text-xs text-forest-420 mt-1">Select the correct value from the sources below</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button icon={Trash2} variant="outline" className="px-4 text-danger-600 border border-danger-600 hover:bg-danger-100" onClick={() => openDiscardDialog(conflict.field)}>
                      Discard
                    </Button>
                    <Button onClick={() => resolveFieldConflict(conflict)} className="px-6">
                      Resolve
                    </Button>
                  </div>
                </div>

                <div className={`grid items-stretch gap-4 mb-4 grid-cols-1 ${sources.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
                  {sources.map((src) => {
                    const key = sourceKey(conflict.field, src.source);
                    const isSelected = selectedByField[conflict.field] === src.source;

                    return (
                      <div key={key} className="h-full">
                        <ConflictValueCard
                          title={src.title}
                          value={src.value}
                          source={src.source}
                          conflict={conflict}
                          isSelected={isSelected}
                          isChainConflict={false}
                          chainRows={null}
                          editedText={editedTextBySource[key] ?? asStringOrEmpty(src.value)}
                          isEditingText={Boolean(editingTextBySource[key])}
                          isModified={Boolean(modifiedBySource[key])}
                          tagLabel={src.tag}
                          onSelect={() => setSelectedByField((prev) => ({ ...prev, [conflict.field]: src.source }))}
                          referenceLink={src.referenceLink}
                          onStartEditText={() => setEditingTextBySource((prev) => ({ ...prev, [key]: true }))}
                          onStopEditText={() => {
                            setEditingTextBySource((prev) => ({ ...prev, [key]: false }));
                            setModifiedBySource((prev) => ({ ...prev, [key]: true }));
                          }}
                          onEditTextChange={(val) => setEditedTextBySource((prev) => ({ ...prev, [key]: val }))}
                          onOpenChainDialog={() => { }}
                          onDeleteChainRow={() => { }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {shouldShowChainConflict && chainConflict && (
        <div className={fieldConflicts.length ? "mt-8" : ""}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-forest-830">Chain of Title</h3>
              <p className="text-xs text-forest-420 mt-1">Select the correct value from the sources below</p>
            </div>
            <div className="flex items-center gap-2">
              <Button icon={Trash2} variant="outline" className="px-4 text-danger-600 border border-danger-600 hover:bg-danger-100" onClick={() => openDiscardDialog(chainConflict.field)}>
                Discard
              </Button>
              <Button className="px-4" onClick={() => resolveFieldConflict(chainConflict)}>
                Resolve
              </Button>
            </div>
          </div>

          <div className={`grid gap-4 grid-cols-1 ${visibleChainSources.length > 1 ? "md:grid-cols-2" : ""}`}>
            {visibleChainSources.map((source) => {
              const key = sourceKey(chainConflict.field, source.source);
              const rows = chainRowsBySource[key] ?? (Array.isArray(source.value) ? (source.value as TransactionRecord[]) : []);

              return (
                <ConflictValueCard
                  key={key}
                  title={source.title}
                  value={rows}
                  source={source.source}
                  conflict={chainConflict}
                  isSelected={selectedByField[chainConflict.field] === source.source}
                  isChainConflict={true}
                  chainRows={rows}
                  editedText=""
                  isEditingText={false}
                  isModified={Boolean(modifiedBySource[key])}
                  tagLabel={source.tag}
                  onSelect={() => setSelectedByField((prev) => ({ ...prev, [chainConflict.field]: source.source }))}
                  referenceLink={source.referenceLink}
                  onStartEditText={() => { }}
                  onStopEditText={() => { }}
                  onEditTextChange={() => { }}
                  onOpenChainDialog={({ mode, fieldName, source: sourceName, rowIndex, rowData }) => {
                    setChainDialog({
                      open: true,
                      mode,
                      fieldName,
                      source: sourceName,
                      rowIndex,
                      rowData,
                    });
                  }}
                  onDeleteChainRow={({ fieldName, source: sourceName, rowIndex }) => {
                    setChainDeleteDialog({
                      open: true,
                      fieldName,
                      source: sourceName,
                      rowIndex,
                    });
                  }}
                />
              );
            })}
          </div>
        </div>
      )}

      <ChainOfTitleDialog
        open={chainDialog.open}
        onOpenChange={(open) => setChainDialog((prev) => ({ ...prev, open }))}
        mode={chainDialog.mode}
        rowData={chainDialog.rowData}
        onSave={handleSaveChainRow}
      />

      <ConfirmDialog
        open={chainDeleteDialog.open}
        onOpenChange={(open) => {
          if (!open) {
            setChainDeleteDialog({ open: false, fieldName: "", source: "", rowIndex: -1 });
          }
        }}
        title="Delete Chain Row"
        description="Are you sure you want to delete this chain of title row? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={handleDeleteChainRow}
        onCancel={() => setChainDeleteDialog({ open: false, fieldName: "", source: "", rowIndex: -1 })}
        variant="danger"
      />

      <ConfirmDialog
        open={discardDialog.open}
        onOpenChange={(open) => {
          if (!open) {
            closeDiscardDialog();
          }
        }}
        title={discardDialog.fieldName ? "Discard Conflict" : "Discard All Conflicts"}
        description={
          discardDialog.fieldName
            ? "Are you sure you want to discard this conflict? The conflict will be removed without applying any value changes."
            : "Are you sure you want to discard all conflicts? All pending conflicts will be removed without applying any value changes."
        }
        confirmText="Discard"
        cancelText="Cancel"
        onConfirm={handleConfirmDiscard}
        onCancel={closeDiscardDialog}
        variant="danger"
      />
    </div>
  );
}

export default ConflictsTab;
