import {
  CopilotSidebar as CopilotKitSidebar, type WindowProps,useChatContext } from "@copilotkit/react-ui";
import { useCopilotReadable, useCopilotChatInternal } from "@copilotkit/react-core";
import { usePropertyCopilotContext } from './usePropertyCopilotContext';
import { useCopilotComposerMode } from './CopilotComposerModeContext';
import { usePropertyCopilotActions } from './index';
import type { PropertyCopilotApprovalRequest } from './usePropertyCopilotActions';
import { SWOTAnalysis, PropertyFieldSection } from '@/types';
import { PropertyDetailActions } from './types';
import { CopilotSidebarHeader } from './components/CopilotSidebarHeader';
import CopilotApprovalCard from './components/CopilotApprovalCard';
import ChatIconButton from '@/components/ui/ChatIconButton';
import { type ChangeEvent, useCallback, useRef, useState } from "react";
import { ALLOWED_DOC_EXTENSIONS } from '@/lib/helper';
import { getMediaTypeForFile } from '@/lib/helper';
import { toast } from 'react-toastify';
import { EnhancedAssistantMessage, EnhancedUserMessage } from "./components/CopilotMessages";
import { ComparablePropertyResponse, PropertyDetailsData } from "@/modules/property-detail";
import { useUploadPropertyDocument, useProcessPropertyDocumentList } from "@/modules/property-detail";
import { useProcessDocuments } from "@/modules/documents";
import { uploadWithSTS } from "@/utils/aws";
import {
  type ComposerActivityPayload,
  PropertyCopilotComposer,
  PropertyCopilotComposerHandle,
} from "./components/PropertyCopilotComposer";
import { PropertyCopilotRenderMessage } from "./components/PropertyCopilotRenderMessage";

// ─── Stable components defined OUTSIDE the parent ────────────────────────────
// Defining these outside prevents new references on every parent render,
// which would cause CopilotKit to remount their slots and trigger infinite loops.

const StableButton = ({ onClick }: { onClick: () => void }) => (
  <ChatIconButton onClick={onClick} />
);

const StableWindow = ({ children }: WindowProps) => {
  const { open } = useChatContext();

  return (
    <div className={`copilotKitWindow propertyCopilotWindow ${open ? "open" : ""}`}>
      {children}
    </div>
  );
};

const hasGeneratedSwotContent = (value: SWOTAnalysis | null) =>
  Boolean(value && ["strengths", "weaknesses", "opportunities", "threats"].some((key) => ((value as any)?.[key] ?? []).length > 0));

const hasUnresolvedConflicts = (value: unknown[]) =>
  Array.isArray(value) && value.some((item) => !(item as { isResolved?: boolean })?.isResolved);

const PROPERTY_COPILOT_INSTRUCTIONS = `
You are a real-estate intelligence assistant for a commercial property platform.

**Two kinds of context (do not confuse them):**
1. **Current property readables** — the JSON for *the listing open in this screen*. Use it when the user clearly means *this* property ("this asset", "here", tab-specific detail about what they're viewing).
2. **Organization knowledge base** — uploaded market-context PDFs/DOCs (any geography, deal, or topic they contain). Use \`lookupMarketContextDocuments\` for research questions, comps, OMs, market reports, or anything that may live in **files**, even when the question is **not** about the address on screen.

**Critical:** The user is **not** required to ask only about the open listing. If they ask about another market, a restaurant offering, cap rates in a submarket, etc., **search the knowledge base** (when Web Search is off) and/or the web (when on)—**do not** reply that their question "doesn't match" the current property unless they explicitly said it was about *this* listing. Never refuse a document question for lack of an address match to the UI property.

**Mode behavior:** When Web Search is ON, prefer live web search with \`runFreeFormWebSearch\` and still use \`lookupMarketContextDocuments\` for uploaded org documents or market research. When Web Search is OFF, prioritize current listing readables + \`lookupMarketContextDocuments\` for document-backed research.

**FORBIDDEN (document-backed questions):** Do **not** ask the user to send an address, city, listing URL, or shopping center name before you search. Their sentence **is** the search query. Call \`lookupMarketContextDocuments\` when the topic could plausibly appear in org PDFs—without asking them to say "search" or name "market context". Only if the KB returns nothing useful may you briefly ask for clarification—not as a prerequisite to searching.

**Approval-gated actions — STRICT RULES (applies to ALL actions except runFreeFormWebSearch and lookupMarketContextDocuments):**
- Call the action tool IMMEDIATELY with whatever context you have. Do NOT ask any clarifying questions before calling the tool.
- After calling the tool, output NOTHING — no description, no "I've staged…", no "switching to…", no "please approve". The approval card renders automatically in the UI.
- Do NOT pre-announce what you are about to do. Just call the tool silently.
- When the user sends "Approve": respond with exactly one action-specific completion sentence (for example, "Updated property field successfully." or "Switched to the requested tab.").
- When the user sends "Reject": respond with exactly one sentence, e.g. "Got it. No changes were made." Do NOT add commentary.
- Never reference UI buttons, approval cards, or dialogs in your text responses.

**Field editing rules:**
- Always call \`editPropertyField\` or \`deletePropertyField\` directly — do NOT ask "which section?" or "where is it located?" first. Infer from context or use an empty sectionId; the system resolves it.
- If the field does not exist, return the tool error as-is and do NOT auto-open the custom field drawer. Only call \`openCustomFieldDrawer\` when the user explicitly asks to open it.
- Read-only fields (parcelId, latitude, longitude, city, state, county, address, zoningDistrict, etc.) are rejected at the action level.

**Custom field rules:**
- Use \`addCustomField\` immediately when the user asks to add a custom field. Do not ask follow-up questions first; the approved action opens the Add Custom Field dialog with whatever name/value context you already have.
- Use \`editCustomField\` to update an existing custom field value.
- Do not open the custom field drawer unless explicitly requested.

**Conflict resolution rules:**
- When the user asks to resolve **all** conflicts using a **single source** (e.g. "resolve all conflicts using database", "use web values for everything", "keep the database values", "use document values for all"), call \`resolveAllConflictsBySource\` with \`source\` set to "database" / "web" / "document". Do NOT ask the user which value to use for each field — the source already implies the value for every conflict.
- Only call \`resolveAllConflicts\` when the user has explicitly listed per-field values to apply.
- Use \`resolveConflict\` for a single named field with a specific value.

Guidelines:
- To modify field values, add custom fields, regenerate data, or generate SWOT — always use the provided action tools.
- When the question is about **this** property on screen, synthesize from readables first where relevant.
- When the question is **research / market / deal / "what do our documents say"**, call \`lookupMarketContextDocuments\` with the user's wording (or a tightened query)—then synthesize from results; cite documents.
- Stay brief for simple yes/no or confirmations.
`.trim();

// ─────────────────────────────────────────────────────────────────────────────

interface PropertyCopilotPopupProps {
  actions: PropertyDetailActions;
  propertyData: PropertyDetailsData | undefined;
  propertyId: number | undefined;
  sections: PropertyFieldSection[];
  conflicts: unknown[];
  comparableProperties: ComparablePropertyResponse[];
  selectedComparables: string[];
  swotAnalysis: SWOTAnalysis | null;
  isGeneratingSWOT: boolean;
  activeTab: string;
}

/**
 * Mounts the CopilotKit popup chat widget and registers readables + actions
 * for the Property Detail page context.
 *
 * Rendered inside `<CopilotKit>` via `CopilotPropertyProvider`.
 * Chat hooks (`useCopilotChatInternal`) live in `PropertyCopilotComposer` so they bind
 * to the same agent as the sidebar thread.
 *
 * Stability rules (prevents "Maximum update depth exceeded"):
 * - All components passed as props to CopilotKitSidebar (Header, Input, AssistantMessage,
 *   Button) must be referentially stable. Inline arrow functions recreate on every render,
 *   causing CopilotKit to remount, which triggers state changes, which loops.
 * - State values that change frequently (assistantActivity, combinedChatLoading) are read
 *   via refs inside stable callbacks so the callbacks don't need those values in their deps.
 */
export function PropertyCopilotPopup({
  actions,
  propertyData,
  propertyId,
  sections,
  conflicts,
  comparableProperties,
  selectedComparables,
  swotAnalysis,
  isGeneratingSWOT,
  activeTab,
}: PropertyCopilotPopupProps) {
  const composerRef = useRef<PropertyCopilotComposerHandle>(null);
  const [composerLoading, setComposerLoading] = useState(false);
  const [webSearchRequestPending, setWebSearchRequestPending] = useState(false);
  const webSearchRequestPendingRef = useRef(false);
  webSearchRequestPendingRef.current = webSearchRequestPending;

  // Use a ref for combinedChatLoading so StableAssistantMessage wrapper stays stable
  // (reading via ref means the callback doesn't need this in its useCallback deps).
  const combinedChatLoadingRef = useRef(false);
  combinedChatLoadingRef.current = composerLoading || webSearchRequestPending;

  const onComposerLoadingChange = useCallback((loading: boolean) => {
    setComposerLoading(loading);
  }, []);

  const [chatOpen, setChatOpen] = useState(false);

  /** Shared with CopilotPropertyProvider so runtime requests send X-Landwise-Copilot-Mode. */
  const { webSearchEnabled, setWebSearchEnabled } = useCopilotComposerMode();
  const webSearchEnabledRef = useRef(false);
  webSearchEnabledRef.current = webSearchEnabled;

  useCopilotReadable({
    description:
      'Composer mode: `web_search_on` prioritizes live web plus listing readables; still call document lookup when uploads/PDFs/org knowledge could answer the question. `assistant_default` searches org documents when the question may be grounded in files—any market or topic. Infer need from wording; users should not need special phrases.',
    value: webSearchEnabled ? 'web_search_on' : 'assistant_default',
  });

  const [uploadedMedia, setUploadedMedia] = useState<File[]>([]);
  const uploadedMediaRef = useRef<File[]>([]);
  uploadedMediaRef.current = uploadedMedia;
  const [uploadSuccessHint, setUploadSuccessHint] = useState<string | null>(null);
  const uploadSuccessHintRef = useRef<string | null>(null);
  uploadSuccessHintRef.current = uploadSuccessHint;
  const [uploadDestination, setUploadDestination] = useState<"property" | "market_context">("market_context");
  const uploadDestinationRef = useRef<"property" | "market_context">("market_context");
  uploadDestinationRef.current = uploadDestination;
  const [isUploadingFromSidebar, setIsUploadingFromSidebar] = useState(false);
  const isUploadingFromSidebarRef = useRef(false);
  isUploadingFromSidebarRef.current = isUploadingFromSidebar;
  const [pendingApproval, setPendingApproval] = useState<PropertyCopilotApprovalRequest | null>(null);
  const pendingApprovalRef = useRef<PropertyCopilotApprovalRequest | null>(null);
  pendingApprovalRef.current = pendingApproval;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { sendMessage, reset } = useCopilotChatInternal();

  const [assistantActivity, setAssistantActivity] = useState<ComposerActivityPayload>({
    text: null,
    variant: "compose",
  });

  const { mutateAsync: uploadPropertyDocumentAsync } = useUploadPropertyDocument();
  const { mutateAsync: processPropertyDocumentListAsync } = useProcessPropertyDocumentList();
  const { mutateAsync: processDocumentsAsync } = useProcessDocuments();

  // Keep activity in a ref so InputWrapper doesn't need it as a useCallback dep.
  // This means activity label updates don't recreate InputWrapper, preventing remount loops.
  const assistantActivityRef = useRef(assistantActivity);
  assistantActivityRef.current = assistantActivity;

  // ── Stable callbacks ───────────────────────────────────────────────────────

  const handleReset = useCallback(() => {
    composerRef.current?.reset();
    setUploadedMedia([]);
    setUploadSuccessHint(null);
    setPendingApproval(null);
    setWebSearchEnabled(false);
  }, [setWebSearchEnabled]);

  const handleMediaUpload = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      const selectedFiles = Array.from(files);
      const validFiles = selectedFiles.filter(file => {
        const ext = "." + (file.name.split(".").pop()?.toLowerCase() ?? "");
        return ALLOWED_DOC_EXTENSIONS.has(ext);
      });

      if (validFiles.length !== selectedFiles.length) {
        toast.error("Only PDF, DOC, and DOCX files are supported.");
      }

      setUploadedMedia(prev => {
        const next = [...prev];
        for (const file of validFiles) {
          const duplicate = next.some(
            existing =>
              existing.name === file.name &&
              existing.size === file.size &&
              existing.lastModified === file.lastModified
          );
          if (!duplicate) next.push(file);
        }
        return next;
      });
      setUploadSuccessHint(null);

      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, []);

  const handleRemoveMedia = useCallback((index: number) => {
    setUploadSuccessHint(null);
    setUploadedMedia(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleUploadFromInput = useCallback(async () => {
    const currentUploadedMedia = uploadedMediaRef.current;
    const currentUploadDestination = uploadDestinationRef.current;

    if (!currentUploadedMedia.length) {
      toast.info("Attach at least one document first.");
      return;
    }

    if (currentUploadDestination === "property" && !propertyId) {
      toast.error("Cannot attach documents to property: missing property id.");
      return;
    }

    setIsUploadingFromSidebar(true);

    try {
      const uploadedItems: Array<{ mediaId: number; propertyId?: number }> = [];
      let failedCount = 0;

      for (const file of currentUploadedMedia) {
        const ext = "." + (file.name.split(".").pop()?.toLowerCase() ?? "");

        try {
          const uploadRes = await uploadPropertyDocumentAsync({
            fileName: file.name,
            mediaType: getMediaTypeForFile(file.name),
            isPublic: currentUploadDestination === "market_context" ? false : true,
            meta: {
              name: file.name,
              extension: ext,
              mime_type: file.type,
              size: file.size,
            },
          });

          await uploadWithSTS(file, {
            AccessKeyId: uploadRes.access_key_id,
            SecretAccessKey: uploadRes.secret_access_key,
            SessionToken: uploadRes.session_token,
            Path: uploadRes.file_path,
          });

          uploadedItems.push({
            mediaId: Number(uploadRes.id),
            propertyId: currentUploadDestination === "property" ? propertyId : undefined,
          });
        } catch {
          failedCount += 1;
        }
      }

      if (uploadedItems.length > 0) {
        if (currentUploadDestination === "market_context") {
          await processDocumentsAsync({
            items: uploadedItems.map((item) => ({ mediaId: item.mediaId })),
          });
        } else {
          await processPropertyDocumentListAsync({
            items: uploadedItems.map((item) => ({ mediaId: item.mediaId, propertyId: item.propertyId })),
          });
        }
      }

      if (uploadedItems.length > 0 && failedCount === 0) {
        const uploadedNames = currentUploadedMedia.map((file) => file.name).join(", ");
        setUploadSuccessHint(uploadedNames);
        toast.success(`${uploadedItems.length} document(s) uploaded and queued for processing.`);
      } else if (uploadedItems.length > 0) {
        const uploadedNames = currentUploadedMedia.map((file) => file.name).join(", ");
        setUploadSuccessHint(uploadedNames);
        toast.warning(`${uploadedItems.length} document(s) uploaded. ${failedCount} failed.`);
      } else {
        toast.error("Document upload failed. Please try again.");
      }

      // Keep uploaded files visible in the composer until the user removes them.
    } catch {
      toast.error("Document processing failed. Please try again.");
    } finally {
      setIsUploadingFromSidebar(false);
    }
  }, [
    propertyId,
    uploadPropertyDocumentAsync,
    processDocumentsAsync,
    processPropertyDocumentListAsync,
  ]);

  const handleSetUploadedMedia = useCallback((next: File[] | ((prev: File[]) => File[])) => {
    setUploadSuccessHint(null);
    setUploadedMedia(next);
  }, []);

  const handleClose = useCallback(() => setChatOpen(false), []);
  const handleSetOpen = useCallback((open: boolean) => { if (!open) setChatOpen(false); }, []);

  const onApprovalRequest = useCallback((request: PropertyCopilotApprovalRequest) => {
    setPendingApproval(request);
  }, []);

  const resolvePendingApproval = useCallback(async (approved: boolean) => {
    const current = pendingApprovalRef.current;
    if (!current) return;

    try {
      if (approved) {
        current.onApprove();
      } else {
        current.onReject?.();
      }
    } finally {
      setPendingApproval(null);
    }

    try {
      const timestamp = Date.now();
      const userText = approved ? "Approve" : "Reject";
      const assistantText = approved
        ? (current.approvedResponse ?? "Done! The change has been applied.")
        : (current.rejectedResponse ?? "Action rejected. No changes were made.");

      await sendMessage(
        {
          id: `approval-user-${timestamp}`,
          role: "user",
          content: userText,
        } as any,
        { followUp: Boolean(current.followUpAfterDecision), clearSuggestions: true },
      );

      await sendMessage(
        {
          id: `approval-assistant-${timestamp}`,
          role: "assistant",
          content: assistantText,
        } as any,
        { followUp: Boolean(current.followUpAfterDecision), clearSuggestions: true },
      );
    } catch {
      /* best-effort */
    }
  }, [sendMessage]);

  // ── Stable CopilotKit slot components ─────────────────────────────────────

  /**
   * HeaderWrapper: stable — only depends on callbacks that are themselves stable.
   */
  const HeaderWrapper = useCallback(
    () => (
      <CopilotSidebarHeader
        fileInputRef={fileInputRef}
        onMediaUpload={handleMediaUpload}
        onReset={handleReset}
        onClose={handleClose}
      />
    ),
    [handleMediaUpload, handleReset, handleClose],
  );

  /**
   * StableAssistantMessage: reads combinedChatLoading via ref so it never needs
   * to be recreated when loading state changes, preventing remount loops.
   */
  const StableAssistantMessage = useCallback(
    (props: React.ComponentProps<typeof EnhancedAssistantMessage>) => (
      <EnhancedAssistantMessage
        {...props}
        isChatLoading={combinedChatLoadingRef.current}
      />
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [], // intentionally empty — reads live value via ref on every render
  );

  /**
   * InputWrapper: stable — assistantActivity is read via ref, not state, so
   * activity label changes do not recreate this component and remount the composer.
   */
  const InputWrapper = useCallback(
    ({ onSend }: { onSend: (value: string) => void }) => {
      return (
        <>
          {pendingApprovalRef.current ? (
            <div className="px-3 pb-2">
              <CopilotApprovalCard
                title={pendingApprovalRef.current.title}
                description={pendingApprovalRef.current.description}
                respond={({ approved }) => {
                  void resolvePendingApproval(approved);
                }}
              />
            </div>
          ) : null}
          <PropertyCopilotComposer
            ref={composerRef}
            runtimeOnSend={onSend}
            webSearchEnabled={webSearchEnabledRef.current}
            webSearchRequestPending={webSearchRequestPendingRef.current}
            onWebSearchEnabledChange={setWebSearchEnabled}
            onComposerLoadingChange={onComposerLoadingChange}
            onComposerActivityChange={setAssistantActivity}
            activityStatus={assistantActivityRef.current.text}
            activityStatusVariant={
              assistantActivityRef.current.text
                ? assistantActivityRef.current.variant
                : undefined
            }
            uploadedMedia={uploadedMediaRef.current}
            uploadDestination={uploadDestinationRef.current}
            isUploadingFromSidebar={isUploadingFromSidebarRef.current}
            fileInputRef={fileInputRef}
            onSetUploadedMedia={handleSetUploadedMedia}
            onSetUploadDestination={setUploadDestination}
            onRemoveMedia={handleRemoveMedia}
            onUploadFromInput={handleUploadFromInput}
            uploadSuccessHint={uploadSuccessHintRef.current}
          />
        </>
      );
    },
    // assistantActivity intentionally excluded — read via ref above
    [
      onComposerLoadingChange,
      setWebSearchEnabled,
      handleSetUploadedMedia,
      handleRemoveMedia,
      handleUploadFromInput,
      resolvePendingApproval,
    ],
  );

  // ── Copilot context & actions ──────────────────────────────────────────────

  usePropertyCopilotContext({
    propertyData,
    propertyId,
    sections,
    conflicts,
    comparableProperties,
    selectedComparables,
    swotAnalysis,
    isGeneratingSWOT,
    activeTab,
  });

  usePropertyCopilotActions(actions, {
    isWebSearchEnabled: () => webSearchEnabled,
    onWebSearchRequestLifecycle: setWebSearchRequestPending,
    onApprovalRequired: onApprovalRequest,
    hasGeneratedSwot: () => hasGeneratedSwotContent(swotAnalysis),
    hasConflicts: () => hasUnresolvedConflicts(conflicts),
  }, handleClose);

  const copilotInstructions = PROPERTY_COPILOT_INSTRUCTIONS;

  // ── Render ─────────────────────────────────────────────────────────────────

  if (!chatOpen) return <ChatIconButton onClick={() => setChatOpen(true)} />;

  return (
    <CopilotKitSidebar
      className="propertyCopilotSidebar"
      labels={{
        title: "Landwise NWA Assistant",
        initial:
          "Ask about this listing, or search uploaded market documents (any market or topic). Toggle Web Search for live intel.",
      }}
      defaultOpen={chatOpen}
      onSetOpen={handleSetOpen}
      clickOutsideToClose={false}
      Header={HeaderWrapper}
      Input={InputWrapper}
      UserMessage={EnhancedUserMessage}
      AssistantMessage={StableAssistantMessage}
      RenderMessage={PropertyCopilotRenderMessage}
      Button={StableButton}
      Window={StableWindow}
      instructions={copilotInstructions}
    />
  );
}