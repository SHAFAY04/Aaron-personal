import {
  type AssistantMessageProps,
  type RenderMessageProps,
  ImageRenderer as DefaultImageRenderer,
} from "@copilotkit/react-ui";
import type { ReactElement } from "react";
import { KB_SOURCES_BEGIN } from "../copilotMessageMarkers";
import { WEB_SEARCH_SOURCES_BEGIN } from "../webSearchMessageMarkers";
import {
  type CopilotDocumentReference,
  extractTextFromUnknown,
  parseKnowledgeBaseSourcesPayload,
  parseWebSearchAssistantBody,
} from "./CopilotMessages";
import type { WebSearchSource } from "@/modules/websearch-chat/api";

/**
 * CopilotKit’s default `RenderMessage` only handles `user` and `assistant`.
 * With reasoning-capable models, AG-UI emits `role: "reasoning"` messages; the default
 * `switch` falls through to `return null`, so the “current” row is blank while a prior
 * assistant row may still be empty — the chat looks like it never replied.
 *
 * This renderer treats `reasoning` like an assistant row (same loading props as upstream).
 * System messages remain hidden so internal runtime events do not become duplicate
 * user-visible assistant answers.
 *
 * **Tool results** (`role: "tool"`) carry the return value of frontend tools (e.g.
 * `runFreeFormWebSearch` markdown + `<<<LANDWISE_WEB_SEARCH_SOURCES>>>`). The default
 * renderer does not draw them, so the user would see the user line and then nothing
 * until/unless a *second* assistant turn streams. We render tool rows with the same
 * `AssistantMessage` UI as normal answers.
 *
 * @see `node_modules/@copilotkit/react-ui/dist/index.mjs` (RenderMessage)
 */
export function PropertyCopilotRenderMessage(props: RenderMessageProps) {
  const {
    message,
    messages,
    inProgress,
    index,
    isCurrentMessage,
    onRegenerate,
    onCopy,
    onThumbsUp,
    onThumbsDown,
    messageFeedback,
    markdownTagRenderers,
    UserMessage,
    AssistantMessage,
    ImageRenderer,
  } = props;

  const Img = ImageRenderer ?? DefaultImageRenderer;
  const role = (message.role as string | undefined) ?? "";
  const maybeGenerativeUI = (message as { generativeUI?: () => ReactElement }).generativeUI;

  // Some CopilotKit message variants (for example HITL/action messages) may not
  // use a role this renderer handles, but still carry generative UI that should
  // be shown to the user.

  /**
   * Scan backward from `index` (exclusive) to find tool messages from the same
   * assistant turn (i.e. between the last user message and this position).
   * Extract KB and web-search source arrays embedded by frontend tool handlers
   * so they can be passed into `EnhancedAssistantMessage` even though the tool
   * rows themselves are hidden (return null below).
   */
  const collectSupplementalSources = (): {
    docSources: CopilotDocumentReference[] | null;
    webSources: WebSearchSource[] | null;
  } => {
    let docSources: CopilotDocumentReference[] | null = null;
    let webSources: WebSearchSource[] | null = null;
    for (let i = index - 1; i >= 0; i--) {
      const m = messages[i] as Record<string, unknown>;
      const r = (m?.role as string | undefined) ?? "";
      if (r === "user") break; // stop at turn boundary
      if (r !== "tool") continue;
      const text = [
        extractTextFromUnknown(m.content),
        extractTextFromUnknown(m.result),
      ]
        .filter(Boolean)
        .join("\n");
      if (!text) continue;
      if (!docSources && text.includes(KB_SOURCES_BEGIN)) {
        const parsed = parseKnowledgeBaseSourcesPayload(text);
        if (parsed.docSources) docSources = parsed.docSources;
      }
      if (!webSources && text.includes(WEB_SEARCH_SOURCES_BEGIN)) {
        const parsed = parseWebSearchAssistantBody(text);
        if (parsed.webSources) webSources = parsed.webSources;
      }
    }
    return { docSources, webSources };
  };

  const renderAsAssistant = (messageRole: string) => {
    if (!AssistantMessage) return null;
    const asAssistant = {
      ...message,
      role: "assistant" as const,
    } as AssistantMessageProps["message"];
    const { docSources: suppDocSources, webSources: suppWebSources } =
      collectSupplementalSources();
    const augmentedRawData =
      suppDocSources || suppWebSources
        ? {
            ...(message as Record<string, unknown>),
            __supplementalDocSources: suppDocSources,
            __supplementalWebSources: suppWebSources,
          }
        : message;
    return (
      <AssistantMessage
        key={message.id ?? index}
        data-message-role={messageRole}
        subComponent={maybeGenerativeUI?.()}
        rawData={augmentedRawData}
        message={asAssistant}
        messages={messages}
        isLoading={inProgress && isCurrentMessage && !message.content}
        isGenerating={inProgress && isCurrentMessage && !!message.content}
        isCurrentMessage={isCurrentMessage}
        onRegenerate={() => onRegenerate?.(message.id)}
        onCopy={onCopy}
        onThumbsUp={onThumbsUp}
        onThumbsDown={onThumbsDown}
        feedback={messageFeedback?.[message.id] ?? null}
        markdownTagRenderers={markdownTagRenderers}
        ImageRenderer={Img}
      />
    );
  };

  if (message.role === "user" && UserMessage) {
    return (
      <UserMessage
        key={message.id ?? index}
        rawData={message}
        data-message-role="user"
        message={message as never}
        ImageRenderer={Img}
      />
    );
  }

  if (role === "tool") {
    return null;
  }

  if ((role === "assistant" || role === "reasoning") && AssistantMessage) {
    return renderAsAssistant(role);
  }

  if (typeof maybeGenerativeUI === "function") {
    return renderAsAssistant(role || "assistant");
  }

  return null;
}
