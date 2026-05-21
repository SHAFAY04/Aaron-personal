import { SWOTAnalysis, SWOTItem } from "@/types";

const SWOT_SECTION_KEYS: Array<keyof SWOTAnalysis> = [
  "strengths",
  "weaknesses",
  "opportunities",
  "threats",
];

const extractSwotPayload = (value: unknown): Record<string, unknown> | null => {
  const visited = new Set<unknown>();
  let current = value;

  while (current && typeof current === "object" && !visited.has(current)) {
    visited.add(current);
    const candidate = current as Record<string, unknown>;

    if (SWOT_SECTION_KEYS.some((key) => key in candidate)) {
      return candidate;
    }

    if ("data" in candidate) {
      current = candidate.data;
      continue;
    }

    break;
  }

  return null;
};

const normalizeSwotItems = (value: unknown): SWOTItem[] => {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry, index) => {
      if (typeof entry === "string") {
        return { id: `swot-${index}-${entry}`, text: entry };
      }

      if (entry && typeof entry === "object") {
        const record = entry as Record<string, unknown>;
        const text = record.text ?? record.value ?? record.label ?? "";
        if (typeof text !== "string" || !text.trim()) return null;

        return {
          id:
            typeof record.id === "string" && record.id.trim()
              ? record.id
              : `swot-${index}-${text}`,
          text,
        };
      }

      return null;
    })
    .filter((item): item is SWOTItem => Boolean(item));
};

export const normalizeSwotAnalysis = (value: unknown): SWOTAnalysis | null => {
  const payload = extractSwotPayload(value);
  if (!payload) return null;

  return {
    strengths: normalizeSwotItems(payload.strengths),
    weaknesses: normalizeSwotItems(payload.weaknesses),
    opportunities: normalizeSwotItems(payload.opportunities),
    threats: normalizeSwotItems(payload.threats),
  };
};

