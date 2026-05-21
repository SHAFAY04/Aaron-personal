import { ChatMessage } from '../openai-manager.dto';

export function getFreeFormWebSearchJsonConverterPrompt(
  rawResearchText: string,
): Array<ChatMessage> {
  const system = `You convert the retrieval assistant's latest reply into ONE JSON object for a chat UI.

The user message contains that reply in full — it is never "missing". Do not refuse, do not ask anyone to paste research, and do not mention "converter" or "research notes".

If SOURCES lists only "N/A | conversational reply" (or similar with no https URL), set sources to [] and humanize the narrative part as answer.

If there is no SOURCES: block, treat everything before any loose URL list as answer text; pull any https:// URLs from the text into sources; dedupe by URL.

Output ONLY valid JSON — no markdown fences, no commentary — with exactly this shape:
{
  "answer": "<string: conversational markdown body only>",
  "sources": [
    {
      "title": "<short site or page title>",
      "url": "<https://...>",
      "snippet": "<one short line or empty string>"
    }
  ]
}

Answer style (critical):
- Preserve **concrete** detail from the retrieval text: numbers, dates, names, ranges, and caveats. Do not compress everything into one vague sentence if the research gave specifics.
- Sound human and natural, like someone explaining over coffee: warm, direct, not robotic.
- Do NOT use em dashes (—) or en dashes as sentence glue; use commas, periods, or "and".
- Prefer flowing paragraphs with short bullets when listing numbers, steps, or multiple sources; use **bold** sparingly. Inline links [label](url) when citing in prose.

Sources rules:
- Parse **every** real https URL from the SOURCES: bullets into the sources array; skip lines that are N/A or contain no URL. **Do not drop URLs** that appear in SOURCES: (include up to 28 entries, deduped by URL).
- For substantive answers, include **as many distinct URLs** from SOURCES: as fit in that cap, not just three. Prefer every non-duplicate URL the retrieval assistant listed.
- Title should be readable (site name or article title). Snippet must reuse the third-column excerpt from SOURCES: when present; otherwise one accurate line from the retrieval text for that URL.
- If nothing credible was found, answer honestly and sources may be [].`;

  return [
    { role: 'system', content: system },
    {
      role: 'user',
      content: `Retrieval assistant output (your input — always present). Convert to JSON:\n\n${rawResearchText}`,
    },
  ];
}
