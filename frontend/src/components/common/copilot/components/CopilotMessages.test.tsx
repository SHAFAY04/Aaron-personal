/**
 * Tests for `EnhancedAssistantMessage` — verifies the contract that prevents the
 * regression where streamed/final assistant content was hidden behind loading dots.
 *
 * Run with: `npm run test`
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  EnhancedAssistantMessage,
  assistantPlainText,
  extractTextFromUnknown,
  parseAssistantPayloadLayers,
  parseKnowledgeBaseSourcesPayload,
  parseWebSearchAssistantBody,
} from "./CopilotMessages";
import {
  KB_SOURCES_BEGIN,
  KB_SOURCES_END,
} from "../copilotMessageMarkers";
import {
  WEB_SEARCH_SOURCES_BEGIN,
  WEB_SEARCH_SOURCES_END,
} from "../webSearchMessageMarkers";

vi.mock("@/assets/images/Images", () => ({
  default: { AssistantIcon: "ai-icon.png" },
}));
vi.mock("@/lib/helper", () => ({ userInitials: () => "RK" }));

type AssistantMessageLike = {
  id?: string;
  role: "assistant";
  content?: unknown;
  toolCalls?: unknown[];
  parts?: unknown;
};

function makeMsg(overrides: Partial<AssistantMessageLike> = {}): AssistantMessageLike {
  return {
    id: "m1",
    role: "assistant",
    content: undefined,
    ...overrides,
  };
}

const baseProps = {
  isLoading: false,
  isGenerating: false,
  isCurrentMessage: true,
  rawData: {} as unknown,
};

describe("extractTextFromUnknown", () => {
  it("returns the string unchanged", () => {
    expect(extractTextFromUnknown("hello")).toBe("hello");
  });

  it("joins string array parts", () => {
    expect(extractTextFromUnknown(["a", "b", "c"])).toBe("abc");
  });

  it("reads `text` off typed text parts", () => {
    expect(
      extractTextFromUnknown([{ type: "text", text: "hi " }, { text: "there" }]),
    ).toBe("hi there");
  });

  it("reads `delta` chunks (streaming shape)", () => {
    expect(extractTextFromUnknown({ delta: "partial" })).toBe("partial");
  });

  it("recurses through nested `content` and `parts`", () => {
    const nested = {
      content: { parts: [{ text: "deep " }, { text: "value" }] },
    };
    expect(extractTextFromUnknown(nested)).toBe("deep value");
  });

  it("returns empty string for null / undefined / unknown shapes", () => {
    expect(extractTextFromUnknown(null)).toBe("");
    expect(extractTextFromUnknown(undefined)).toBe("");
    expect(extractTextFromUnknown({ foo: "bar" })).toBe("");
  });
});

describe("assistantPlainText", () => {
  it("falls back to message-level `parts` when `content` is empty", () => {
    expect(
      assistantPlainText(
        makeMsg({ content: "", parts: [{ text: "from parts" }] }) as never,
      ),
    ).toBe("from parts");
  });

  it("returns trimmed text from `content` strings", () => {
    expect(
      assistantPlainText(makeMsg({ content: "  hello  " }) as never),
    ).toBe("hello");
  });

  it("falls back to rawData when message content is empty", () => {
    expect(
      assistantPlainText(makeMsg({ content: "" }) as never, {
        parts: [{ text: "from raw" }],
      }),
    ).toBe("from raw");
  });
});

describe("extractTextFromUnknown — extra shapes", () => {
  it("reads string `result`", () => {
    expect(extractTextFromUnknown({ result: "tool output" })).toBe("tool output");
  });
});

describe("parseKnowledgeBaseSourcesPayload", () => {
  it("returns unchanged body when no KB markers", () => {
    const r = parseKnowledgeBaseSourcesPayload("Hello.");
    expect(r.displayBody).toBe("Hello.");
    expect(r.docSources).toBeNull();
  });

  it("splits answer and document references JSON", () => {
    const payload = {
      sources: [
        {
          documentName: "OM.pdf",
          url: "https://example.com/doc",
          pageLabel: "3, 4",
          excerpt: "Lease term discussion…",
        },
      ],
    };
    const raw = `Lease is 5 years.\n${KB_SOURCES_BEGIN}${JSON.stringify(payload)}${KB_SOURCES_END}`;
    const r = parseKnowledgeBaseSourcesPayload(raw);
    expect(r.displayBody).toBe("Lease is 5 years.");
    expect(r.docSources).toHaveLength(1);
    expect(r.docSources?.[0]?.documentName).toBe("OM.pdf");
    expect(r.docSources?.[0]?.pageLabel).toBe("3, 4");
  });
});

describe("parseAssistantPayloadLayers", () => {
  it("strips KB then web markers", () => {
    const kbPart = {
      sources: [
        {
          documentName: "A.pdf",
          url: "https://x/a",
          pageLabel: "1",
          excerpt: "x".repeat(20),
        },
      ],
    };
    const webSrc = [{ title: "News", url: "https://news.example" }];
    const raw = `Intro.\n${KB_SOURCES_BEGIN}${JSON.stringify(kbPart)}${KB_SOURCES_END}\nMore.\n${WEB_SEARCH_SOURCES_BEGIN}${JSON.stringify({ sources: webSrc })}${WEB_SEARCH_SOURCES_END}`;
    const r = parseAssistantPayloadLayers(raw);
    expect(r.displayBody).toBe("Intro.\n\nMore.");
    expect(r.docSources).toHaveLength(1);
    expect(r.webSources).toEqual(webSrc);
  });
});

describe("parseWebSearchAssistantBody", () => {
  it("returns the unchanged body when no markers are present", () => {
    const r = parseWebSearchAssistantBody("Just markdown.");
    expect(r.displayBody).toBe("Just markdown.");
    expect(r.webSources).toBeNull();
  });

  it("splits body and parses sources JSON between markers", () => {
    const sources = [{ title: "A", url: "https://a.example/x" }];
    const raw = `Body line.\n${WEB_SEARCH_SOURCES_BEGIN}${JSON.stringify({
      sources,
    })}${WEB_SEARCH_SOURCES_END}`;
    const r = parseWebSearchAssistantBody(raw);
    expect(r.displayBody).toBe("Body line.");
    expect(r.webSources).toEqual(sources);
  });

  it("falls back to whole content when markers are malformed JSON", () => {
    const raw = `Hi.${WEB_SEARCH_SOURCES_BEGIN}not-json${WEB_SEARCH_SOURCES_END}`;
    const r = parseWebSearchAssistantBody(raw);
    expect(r.webSources).toBeNull();
    expect(r.displayBody).toBe(raw);
  });
});

describe("EnhancedAssistantMessage", () => {
  it("shows loading dots when current message has no text and chat is loading", () => {
    render(
      <EnhancedAssistantMessage
        {...baseProps}
        isLoading
        message={makeMsg() as never}
        isChatLoading
      />,
    );
    expect(screen.getByTestId("copilot-assistant-loading")).toBeInTheDocument();
    expect(screen.queryByTestId("copilot-assistant-text")).toBeNull();
  });

  it("shows loading dots when CopilotKit marks isGenerating but content is [] (truthy, no extractable text)", () => {
    render(
      <EnhancedAssistantMessage
        {...baseProps}
        isLoading={false}
        isGenerating
        message={makeMsg({ content: [] as unknown }) as never}
        isChatLoading={false}
      />,
    );
    expect(screen.getByTestId("copilot-assistant-loading")).toBeInTheDocument();
    expect(screen.queryByTestId("copilot-assistant-text")).toBeNull();
  });

  it("renders streamed text (does NOT replace it with dots) while still loading", () => {
    render(
      <EnhancedAssistantMessage
        {...baseProps}
        isGenerating
        message={makeMsg({ content: "Streaming text…" }) as never}
        isChatLoading
      />,
    );
    expect(screen.getByTestId("copilot-assistant-text")).toHaveTextContent(
      "Streaming text…",
    );
    expect(screen.queryByTestId("copilot-assistant-loading")).toBeNull();
  });

  it("renders final text after the run ends, even with no current-message flag", () => {
    render(
      <EnhancedAssistantMessage
        {...baseProps}
        isCurrentMessage={false}
        message={makeMsg({ content: "Done." }) as never}
        isChatLoading={false}
      />,
    );
    expect(screen.getByTestId("copilot-assistant-text")).toHaveTextContent("Done.");
  });

  it("renders text when content arrives only as `parts` (AG-UI streamed shape)", () => {
    render(
      <EnhancedAssistantMessage
        {...baseProps}
        message={
          makeMsg({
            content: undefined,
            parts: [{ type: "text", text: "From parts" }],
          }) as never
        }
        isChatLoading={false}
      />,
    );
    expect(screen.getByTestId("copilot-assistant-text")).toHaveTextContent(
      "From parts",
    );
  });

  it("returns null for an empty assistant message that is not the active row", () => {
    const { container } = render(
      <EnhancedAssistantMessage
        {...baseProps}
        isCurrentMessage={false}
        message={makeMsg({ toolCalls: [{ id: "t1" }] }) as never}
        isChatLoading={false}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders document references when KB markers are present", () => {
    const payload = {
      sources: [
        {
          documentName: "Report.pdf",
          url: "https://example.com/r",
          pageLabel: "12",
          excerpt: "y".repeat(20),
        },
      ],
    };
    const content = `Answer only.\n${KB_SOURCES_BEGIN}${JSON.stringify(payload)}${KB_SOURCES_END}`;
    render(
      <EnhancedAssistantMessage
        {...baseProps}
        message={makeMsg({ content }) as never}
        isChatLoading={false}
      />,
    );
    expect(screen.getByTestId("copilot-assistant-text")).toHaveTextContent(
      "Answer only.",
    );
    expect(screen.getByTestId("copilot-assistant-doc-sources")).toHaveTextContent(
      "Report.pdf",
    );
    expect(screen.getByTestId("copilot-assistant-doc-sources")).toHaveTextContent(
      "Page",
    );
    expect(screen.queryByTestId("copilot-assistant-sources")).toBeNull();
  });

  it("renders web-search sources when present in markdown", () => {
    const sources = [
      { title: "Source One", url: "https://example.com/one" },
      { title: "Source Two", url: "https://example.com/two" },
    ];
    const content = `Answer body.\n${WEB_SEARCH_SOURCES_BEGIN}${JSON.stringify({
      sources,
    })}${WEB_SEARCH_SOURCES_END}`;
    render(
      <EnhancedAssistantMessage
        {...baseProps}
        message={makeMsg({ content }) as never}
        isChatLoading={false}
      />,
    );
    expect(screen.getByTestId("copilot-assistant-text")).toHaveTextContent(
      "Answer body.",
    );
    const sourcesBlock = screen.getByTestId("copilot-assistant-sources");
    expect(sourcesBlock).toHaveTextContent("Source One");
    expect(sourcesBlock).toHaveTextContent("Source Two");
  });
});
