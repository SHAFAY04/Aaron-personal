import {
  forwardRef,
  type Dispatch,
  type RefObject,
  type SetStateAction,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { useCopilotChatInternal } from "@copilotkit/react-core";
import { collectUserMessageBodies } from "@/lib/copilot-chat-transcript";
import { userMessageSuggestsKnowledgeBase } from "@/lib/copilot-kb-intent";
import { EnhancedInput } from "./CopilotChatInput";

export type ComposerActivityPayload = {
  text: string | null;
  variant: "web" | "documents" | "compose";
};

export interface PropertyCopilotComposerHandle {
  reset: () => void;
}

type PropertyCopilotComposerProps = {
  /** CopilotKit passes this from the sidebar chat to continue a normal agent run. */
  runtimeOnSend: (value: string) => void;
  webSearchEnabled: boolean;
  /** True while the parallel web-search HTTP flow is in flight (parent state). */
  webSearchRequestPending?: boolean;
  onWebSearchEnabledChange: (enabled: boolean) => void;
  /** CopilotKit agent run loading only (not frontend tool / web-search pending — parent merges those). */
  onComposerLoadingChange: (loading: boolean) => void;
  /** Derives loading strip: KB-shaped user message → document search label; else compose. */
  onComposerActivityChange?: (activity: ComposerActivityPayload) => void;
  /** Shown above the composer while the assistant is busy (web vs documents). */
  activityStatus?: string | null;
  /** Drives loading strip styling (document search vs web vs generic). */
  activityStatusVariant?: "web" | "documents" | "compose";
  uploadedMedia: File[];
  uploadDestination: "property" | "market_context";
  isUploadingFromSidebar: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onSetUploadedMedia: Dispatch<SetStateAction<File[]>>;
  onSetUploadDestination: Dispatch<SetStateAction<"property" | "market_context">>;
  onRemoveMedia: (index: number) => void;
  onUploadFromInput: () => void;
  uploadSuccessHint?: string | null;
};

/**
 * Must render as the Copilot sidebar `Input` so `useCopilotChatInternal` shares the same
 * agent/messages as the visible thread.
 *
 * Loading UI: parent merges this hook's `isLoading` with web-search tool pending state so
 * dots show while `POST /websearch/chat` runs (CopilotKit often clears `isLoading` during tools).
 */
export const PropertyCopilotComposer = forwardRef<
  PropertyCopilotComposerHandle,
  PropertyCopilotComposerProps
>(function PropertyCopilotComposer(
  {
    runtimeOnSend,
    webSearchEnabled,
    webSearchRequestPending = false,
    onWebSearchEnabledChange,
    onComposerLoadingChange,
    onComposerActivityChange,
    activityStatus,
    activityStatusVariant = "compose",
    uploadedMedia,
    uploadDestination,
    isUploadingFromSidebar,
    fileInputRef,
    onSetUploadedMedia,
    onSetUploadDestination,
    onRemoveMedia,
    onUploadFromInput,
    uploadSuccessHint,
  },
  ref,
) {
  const { reset, isLoading, messages } = useCopilotChatInternal();

  useImperativeHandle(
    ref,
    () => ({
      reset: () => {
        reset();
        onWebSearchEnabledChange(false);
      },
    }),
    [reset, onWebSearchEnabledChange],
  );

  useEffect(() => {
    onComposerLoadingChange(isLoading);
  }, [isLoading, onComposerLoadingChange]);

  const prevActivityRef = useRef<string | null>(undefined);

useEffect(() => {
  if (!onComposerActivityChange) return;
  const busy = isLoading || webSearchRequestPending;

  let next: ComposerActivityPayload;

  if (!busy) {
    next = { text: null, variant: "compose" };
  } else if (webSearchEnabled) {
    if (webSearchRequestPending) {
      next = { text: "Searching the web…", variant: "web" };
    } else if (isLoading) {
      next = { text: "Composing your answer…", variant: "compose" };
    } else {
      next = { text: null, variant: "compose" };
    }
  } else if (isLoading) {
    // Derive docHint from messages lazily — don't put messages in deps
    const bodies = collectUserMessageBodies(messages);
    const lastUser = bodies[bodies.length - 1] ?? "";
    const docHint = userMessageSuggestsKnowledgeBase(lastUser);

    next = docHint
      ? { text: "Searching your documents & property context…", variant: "documents" }
      : { text: "Composing your answer…", variant: "compose" };
  } else {
    next = { text: null, variant: "compose" };
  }

  // Only call setState if the value actually changed — breaks the cycle
  if (next.text !== prevActivityRef.current) {
    prevActivityRef.current = next.text;
    onComposerActivityChange(next);
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [isLoading, webSearchEnabled, webSearchRequestPending, onComposerActivityChange]);

  const messagesLengthRef = useRef(messages.length);

  useEffect(() => {
    messagesLengthRef.current = messages.length;
  });

  useEffect(() => {
    const scrollToBottom = () => {
      const container = document.querySelector(".copilotKitMessagesContainer");
      if (container) container.scrollTop = container.scrollHeight;
    };
    const timeoutId = setTimeout(scrollToBottom, 100);
    return () => clearTimeout(timeoutId);
  }, [messagesLengthRef.current, isLoading]);

  const sendMessage = useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;
      runtimeOnSend(text);
    },
    [runtimeOnSend],
  );

  return (
    <EnhancedInput
      onSend={(value) => void sendMessage(value)}
      webSearchEnabled={webSearchEnabled}
      onWebSearchEnabledChange={onWebSearchEnabledChange}
      isLoading={isLoading}
      activityStatus={activityStatus}
      activityStatusVariant={activityStatusVariant}
      uploadedMedia={uploadedMedia}
      uploadDestination={uploadDestination}
      isUploadingFromSidebar={isUploadingFromSidebar}
      fileInputRef={fileInputRef}
      onSetUploadedMedia={onSetUploadedMedia}
      onSetUploadDestination={onSetUploadDestination}
      onRemoveMedia={onRemoveMedia}
      onUploadFromInput={onUploadFromInput}
      uploadSuccessHint={uploadSuccessHint}
    />
  );
});
