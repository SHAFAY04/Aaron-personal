/**
 * Builds a plain-text transcript from CopilotKit chat messages for **HTTP-side**
 * tools (e.g. Nest `POST /websearch/chat` `conversationContext`).
 *
 * - Strips embedded web-search source payloads so the model does not re-ingest JSON.
 * - Supports both GraphQL `TextMessage` instances and AG-UI plain message objects
 *   from `useCopilotChatInternal().messages`.
 *
 * Not used by the CopilotKit runtime itself; only for our custom parallel flows.
 */
import { Role, TextMessage } from "@copilotkit/runtime-client-gql";
import { stripCopilotPayloadMarkersFromThreadText } from "@/components/common/copilot/copilotMessageMarkers";

const DEFAULT_MAX_TURNS = 14;

function isGqlTextMessage(m: unknown): m is TextMessage {
  return (
    typeof m === "object" &&
    m !== null &&
    "isTextMessage" in m &&
    typeof (m as TextMessage).isTextMessage === "function" &&
    (m as TextMessage).isTextMessage()
  );
}

function plainTextFromUnknownContent(content: unknown): string {
  if (typeof content === "string") return content.trim();
  if (!Array.isArray(content)) return "";
  return content
    .map((part) => {
      if (typeof part === "string") return part;
      if (
        part &&
        typeof part === "object" &&
        "text" in part &&
        typeof (part as { text: unknown }).text === "string"
      ) {
        return (part as { text: string }).text;
      }
      return "";
    })
    .join("")
    .trim();
}

/** Ordered user text bodies only (for web-search query fusion). */
export function collectUserMessageBodies(
  messages: readonly unknown[],
): string[] {
  const bodies: string[] = [];
  for (const m of messages) {
    if (isGqlTextMessage(m)) {
      if (m.role !== Role.User) continue;
      const raw = typeof m.content === "string" ? m.content.trim() : "";
      if (raw) bodies.push(raw);
      continue;
    }
    const ag = lineFromAgUiLikeMessage(m);
    if (ag?.speaker === "User") bodies.push(ag.body);
  }
  return bodies;
}

function lineFromAgUiLikeMessage(
  m: unknown,
): { speaker: "User" | "Assistant"; body: string } | null {
  if (typeof m !== "object" || m === null) return null;
  const roleRaw = (m as { role?: string }).role;
  const r = typeof roleRaw === "string" ? roleRaw.toLowerCase() : "";
  if (r !== "user" && r !== "assistant") return null;
  const raw = plainTextFromUnknownContent((m as { content?: unknown }).content);
  if (!raw) return null;
  const body =
    r === "assistant" ? stripCopilotPayloadMarkersFromThreadText(raw) : raw;
  if (!body.trim()) return null;
  return { speaker: r === "user" ? "User" : "Assistant", body };
}

export function buildCopilotChatTranscript(
  messages: readonly unknown[],
  options?: { maxTurns?: number; maxChars?: number },
): string | undefined {
  const maxTurns = options?.maxTurns ?? DEFAULT_MAX_TURNS;
  const lines: string[] = [];

  for (const m of messages) {
    if (isGqlTextMessage(m)) {
      const tm = m;
      const raw =
        typeof tm.content === "string" ? tm.content.trim() : "";
      if (!raw) continue;
      const body =
        tm.role === Role.Assistant
          ? stripCopilotPayloadMarkersFromThreadText(raw)
          : raw;
      if (!body.trim()) continue;
      const speaker = tm.role === Role.User ? "User" : "Assistant";
      lines.push(`${speaker}: ${body}`);
      continue;
    }

    const ag = lineFromAgUiLikeMessage(m);
    if (ag) lines.push(`${ag.speaker}: ${ag.body}`);
  }

  if (lines.length === 0) return undefined;
  const slice = lines.slice(-maxTurns);
  let result = slice.join("\n\n");
  const maxChars = options?.maxChars;
  if (typeof maxChars === "number" && maxChars > 0 && result.length > maxChars) {
    result = result.slice(-maxChars);
  }
  return result;
}
