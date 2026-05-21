import { useEffect, useMemo, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import {
  SWOTAnalysis,
  SWOTItem,
  SWOT_ITEM_MAX_LENGTH,
  SWOT_ITEMS_PER_SECTION_MAX,
} from "@/types";
import { Button, ConfirmDialog } from "@/components/ui";
import { AlertBanner } from "@/components/common";
import { swotSections } from "@/constants/constants";
import { RegenerateSwotDialog, SwotCard } from "@/pages/properties/components";
import { toast } from "react-toastify";
import GenerateSWOT from "./GenerateSWOT";
import SwotAnalysisLoader from "./SwotAnalysisLoader";
import { useGeneratePropertySWOT, useGetPropertySWOT } from "@/modules/property-detail";
import { normalizeSwotAnalysis } from "./swotNormalize";

interface SwotTabProps {
  isDataStale: boolean;
  propertyId: number | undefined;
  externalSwotData?: SWOTAnalysis | null;
  onExternalSwotDataChange?: (value: SWOTAnalysis | null) => void;
  externalDeleteTrigger?: { requestId: number; section: keyof SWOTAnalysis; itemId: string } | null;
  onExternalDeleteTriggerHandled?: () => void;
  onRequestGenerate?: () => void;
  generateSignal?: number;
  onGenerateComplete?: () => void;
  hasUnsavedChanges?: boolean;
  onUnsavedChangesCleared?: () => void;
}

type PendingDeleteState = { section: keyof SWOTAnalysis; itemId: string } | null;

const SWOT_SECTION_KEYS: Array<keyof SWOTAnalysis> = [
  "strengths",
  "weaknesses",
  "opportunities",
  "threats",
];

const hasSwotContent = (value: SWOTAnalysis | null) =>
  Boolean(value && SWOT_SECTION_KEYS.some((key) => (value[key] ?? []).length > 0));

const toGenerateSwotData = (value: SWOTAnalysis | null) => {
  if (!value) return undefined;

  return {
    strengths: value.strengths.map((item) => item.text),
    weaknesses: value.weaknesses.map((item) => item.text),
    opportunities: value.opportunities.map((item) => item.text),
    threats: value.threats.map((item) => item.text),
  };
};

const SwotTab = ({
  isDataStale,
  propertyId,
  externalSwotData,
  onExternalSwotDataChange,
  externalDeleteTrigger,
  onExternalDeleteTriggerHandled,
  onRequestGenerate,
  generateSignal = 0,
  onGenerateComplete,
  hasUnsavedChanges = false,
  onUnsavedChangesCleared,
}: SwotTabProps) => {
  const { data: existingSwotResponse, refetch: refetchSwot } = useGetPropertySWOT(propertyId);
  const { mutateAsync: generatePropertySWOTAsync, isPending: isGenerating } = useGeneratePropertySWOT();
  const existingSwotData = useMemo(() => normalizeSwotAnalysis(existingSwotResponse), [existingSwotResponse]);

  // Initialize from external (copilot-managed) data if available to avoid flash of GenerateSWOT.
  const [localSwotData, setLocalSwotData] = useState<SWOTAnalysis | null>(externalSwotData ?? null);

  const [swotInstructionDialogOpen, setSwotInstructionDialogOpen] = useState(false);

  // Sync from API only when no external (copilot-managed) data is present, so copilot edits
  // are not overridden by background refetches.
  useEffect(() => {
    if (externalSwotData == null) {
      setLocalSwotData(existingSwotData);
    }
  }, [existingSwotData, externalSwotData]);

  useEffect(() => {
    if (externalSwotData !== undefined) {
      setLocalSwotData(externalSwotData);
    }
  }, [externalSwotData]);

  useEffect(() => {
    if (!externalDeleteTrigger) return;
    setPendingDelete({
      section: externalDeleteTrigger.section,
      itemId: externalDeleteTrigger.itemId,
    });
    onExternalDeleteTriggerHandled?.();
  }, [externalDeleteTrigger, onExternalDeleteTriggerHandled]);

  // Trigger generation when parent signals via generateSignal
  useEffect(() => {
    if (!generateSignal) return;
    void generatePropertySWOTAsync({ propertyId }, {
      onSuccess: () => {
        toast.success("SWOT analysis generated successfully.");
        refetchSwot();
        onUnsavedChangesCleared?.();
        onGenerateComplete?.();
      },
      onError: () => {
        toast.error("Failed to generate SWOT analysis.");
        onGenerateComplete?.();
      },
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generateSignal]);

  const swotData = localSwotData ?? existingSwotData ?? null;
  const [editingItem, setEditingItem] = useState<{ section: keyof SWOTAnalysis; id: string } | null>(null);
  const [editValue, setEditValue] = useState("");
  const [addingToSection, setAddingToSection] = useState<keyof SWOTAnalysis | null>(null);
  const [newItemText, setNewItemText] = useState("");
  const [pendingDelete, setPendingDelete] = useState<PendingDeleteState>(null);
  const [swotInstructions, setSwotInstructions] = useState("");

  const updateSwotData = (updater: (current: SWOTAnalysis | null) => SWOTAnalysis | null) => {
    setLocalSwotData((prev) => {
      const current = prev ?? externalSwotData ?? existingSwotData ?? null;
      const next = updater(current);
      onExternalSwotDataChange?.(next);
      return next;
    });
  };

  const onRegenerate = () => {
    setSwotInstructionDialogOpen(true);
  };

  const handleStartEdit = (section: keyof SWOTAnalysis, item: SWOTItem) => {
    setEditingItem({ section, id: item.id });
    setEditValue(item.text);
  };

  const handleSaveEdit = (section: keyof SWOTAnalysis, itemId: string) => {
    const trimmed = editValue.trim();
    if (!trimmed) {
      setEditingItem(null);
      setEditValue("");
      return;
    }
    if (trimmed.length > SWOT_ITEM_MAX_LENGTH) {
      toast.error(`SWOT items must be ${SWOT_ITEM_MAX_LENGTH} characters or fewer.`);
      return;
    }
    updateSwotData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [section]: (prev[section] ?? []).map((item: SWOTItem) =>
          item.id === itemId ? { ...item, text: trimmed } : item
        ),
      };
    });
    setEditingItem(null);
    setEditValue("");
  };

  const handleAddItem = (section: keyof SWOTAnalysis) => {
    const sectionCount = (swotData?.[section] ?? []).length;
    if (sectionCount >= SWOT_ITEMS_PER_SECTION_MAX) {
      toast.info(`You can add up to ${SWOT_ITEMS_PER_SECTION_MAX} items in ${section}.`);
      return;
    }
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    if (trimmed.length > SWOT_ITEM_MAX_LENGTH) {
      toast.error(`SWOT items must be ${SWOT_ITEM_MAX_LENGTH} characters or fewer.`);
      return;
    }
    updateSwotData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [section]: [...(prev[section] ?? []), { id: crypto.randomUUID(), text: trimmed }],
      };
    });
    setNewItemText("");
    setAddingToSection(null);
  };

  const handleCloseDeleteDialog = () => {
    setPendingDelete(null);
  };

  const handleConfirmDelete = () => {
    if (pendingDelete) {
      updateSwotData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          [pendingDelete.section]: (prev[pendingDelete.section] ?? []).filter(
            (item: SWOTItem) => item.id !== pendingDelete.itemId
          ),
        };
      });
    }
    handleCloseDeleteDialog();
  };

  const handleCancelDelete = () => {
    handleCloseDeleteDialog();
  };

  const handleRegenerateSwot = () => {
    void generatePropertySWOTAsync(
      {
        existingSwotData: toGenerateSwotData(swotData),
        instructions: swotInstructions,
        propertyId,
      },
      {
        onSuccess: () => {
          toast.success("SWOT analysis regenerated successfully.");
          refetchSwot();
          setSwotInstructionDialogOpen(false);
        },
        onError: () => {
          setSwotInstructionDialogOpen(false);
        },
      },
    );
  };

  const unsavedChangesBanner = hasUnsavedChanges ? (
    <div className="mb-6">
      <AlertBanner
        className="bg-yellow-50 border-yellow-200"
        icon={<AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-600" />}
        title="Property Changes Pending"
        titleClassName="text-yellow-900"
        description="Save your property changes before generating or regenerating the SWOT analysis."
        descriptionClassName="text-yellow-800"
        action={
          <Button
            onClick={onRequestGenerate}
            size="sm"
            variant="outline"
            className="border-yellow-600 text-yellow-900 hover:bg-yellow-100"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Regenerate SWOT
          </Button>
        }
      />
    </div>
  ) : null;

  // No data — show generate prompt
  if (!hasSwotContent(swotData)) {
    return (
      <div className="p-6">
        {unsavedChangesBanner}
        <GenerateSWOT
          swotData={swotData}
          onRequestGenerate={onRequestGenerate}
          isGenerating={isGenerating}
        />
      </div>
    );
  }


  return (
    <div className="p-6">
      {unsavedChangesBanner}
      {isDataStale && (
        <div className="mb-6">
          <AlertBanner
            className="bg-yellow-50 border-yellow-200"
            icon={<AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-600" />}
            title="Property Data Updated"
            titleClassName="text-yellow-900"
            description="The current SWOT analysis may be outdated. Property data has been modified since this analysis was generated."
            descriptionClassName="text-yellow-800"
            action={
              <Button
                onClick={handleRegenerateSwot}
                size="sm"
                variant="outline"
                className="border-yellow-600 text-yellow-900 hover:bg-yellow-100"
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <>
                    <div className="w-3 h-3 border-2 border-yellow-900 border-t-transparent rounded-full animate-spin mr-2" />
                    Regenerating...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Regenerate SWOT
                  </>
                )}
              </Button>
            }
          />
        </div>
      )}
      {isGenerating ? <SwotAnalysisLoader stepDuration={4000} onComplete={()=>{}} /> : <>
      <div className="flex items-center justify-between mb-6">
        <div>
        <div className="flex gap-1 items-center">
          <h3 className="text-lg font-semibold text-forest-830">SWOT Analysis</h3>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-teal-50 text-teal-700 border border-teal-200">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-500 inline-block" />
            Up to 10 items per section
          </span>
        </div>
          <p className="text-sm text-forest-420 mt-1">Review and edit the analysis below.</p>
        </div>
        <Button onClick={onRegenerate} variant="outline" disabled={isGenerating}>
          {isGenerating ? (
            <>
              <div className="w-4 h-4 border-2 border-forest-420 border-t-transparent rounded-full animate-spin mr-2" />
              Regenerating...
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4 mr-2" />
              Regenerate
            </>
          )}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {swotSections.map(({ key, label, icon, bgColor, accentColor }) => (
          <SwotCard
            key={key}
            sectionKey={key}
            label={label}
            icon={icon}
            bgColor={bgColor}
            accentColor={accentColor}
            items={swotData?.[key] || []}
            editingItem={editingItem}
            editValue={editValue}
            addingToSection={addingToSection}
            newItemText={newItemText}
            onStartEdit={handleStartEdit}
            onSaveEdit={handleSaveEdit}
            onCancelEdit={() => { setEditingItem(null); setEditValue(""); }}
            onDeleteItem={(section, itemId) => setPendingDelete({ section, itemId })}
            onRequestDelete={(section, itemId) => setPendingDelete({ section, itemId })}
            onStartAdd={(section) => {
              const sectionCount = (swotData?.[section] ?? []).length;
              if (sectionCount >= SWOT_ITEMS_PER_SECTION_MAX) {
                toast.info(`You can add up to ${SWOT_ITEMS_PER_SECTION_MAX} items in ${section}.`);
                return;
              }
              setAddingToSection(section);
            }}
            onAddItem={handleAddItem}
            onCancelAdd={() => { setAddingToSection(null); setNewItemText(""); }}
            setEditValue={setEditValue}
            setNewItemText={setNewItemText}
            maxItems={SWOT_ITEMS_PER_SECTION_MAX}
            maxLength={SWOT_ITEM_MAX_LENGTH}
          />
        ))}
      </div>
      </>}

      <ConfirmDialog
        open={!!pendingDelete}
        onOpenChange={open => { if (!open) handleCloseDeleteDialog(); }}
        title="Delete SWOT item"
        description={`Are you sure you want to delete this ${pendingDelete?.section ?? ""} item?`}
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
        variant="danger"
      />
      <RegenerateSwotDialog
        open={swotInstructionDialogOpen}
        isGenerating={isGenerating}
        onClose={() => setSwotInstructionDialogOpen(false)}
        onRegenerate={handleRegenerateSwot}
      />
    </div>
  );
};

export default SwotTab;