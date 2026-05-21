import { afterEach, describe, expect, it, vi } from "vitest";
import {
  WEB_SEARCH_SOURCES_BEGIN,
  WEB_SEARCH_SOURCES_END,
} from "@/components/common/copilot/webSearchMessageMarkers";

const runOpenWebSearchChatMock = vi.fn();

vi.mock("@/modules/websearch-chat/runOpenWebSearchChat", () => ({
  runOpenWebSearchChat: (args: unknown) => runOpenWebSearchChatMock(args),
}));

vi.mock("@/lib/web-search-dispatch", () => ({
  evaluateWebSearchDispatch: () => ({ kind: "search" as const, query: "q1" }),
}));

import { executeFreeFormWebSearchTool } from "./freeFormWebSearchFrontendTool";

afterEach(() => {
  runOpenWebSearchChatMock.mockReset();
});

describe("executeFreeFormWebSearchTool", () => {
  it("returns markdown with embedded source markers for the assistant UI (chips)", async () => {
    runOpenWebSearchChatMock.mockResolvedValue({
      answer: "Summary line.",
      sources: [{ title: "County", url: "https://example.com/c" }],
    });

    const out = await executeFreeFormWebSearchTool({ query: "test query" });

    expect(out).toContain("Summary line.");
    expect(out).toContain(WEB_SEARCH_SOURCES_BEGIN);
    expect(out).toContain(WEB_SEARCH_SOURCES_END);
    const i = out.indexOf(WEB_SEARCH_SOURCES_BEGIN);
    const j = out.indexOf(WEB_SEARCH_SOURCES_END, i);
    expect(i).toBeGreaterThan(-1);
    expect(j).toBeGreaterThan(i);
    const json = out.slice(i + WEB_SEARCH_SOURCES_BEGIN.length, j);
    const payload = JSON.parse(json.trim()) as { sources: { title: string; url: string }[] };
    expect(payload.sources).toHaveLength(1);
    expect(payload.sources[0].url).toBe("https://example.com/c");
  });
});
