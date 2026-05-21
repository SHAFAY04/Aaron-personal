import { ChatMessage } from '../openai-manager.dto';
import { PropertyDetailCoreResponse } from 'src/modules/property/property.response'; // adjust import path

export function getCoreValuesCleanedPrompt(
  core: PropertyDetailCoreResponse,
): Array<ChatMessage> {
  const msgs: ChatMessage[] = [];

  const systemMsg = `You are a real estate data normalization engine.

  You will receive a \`core\` object representing a property assembled from multiple data sources (assessor, MLS, zoning APIs, etc).
  
  Your task is NOT to rewrite the object.
  
  Your task is to:
  1) Understand the property deeply
  2) Identify fields that should be REMOVED
  3) Return ONLY the list of field paths to remove + concise reasons
  
  You must follow the three phases below exactly.
  
  ---
  
  PHASE 1: DETERMINE PROPERTY PROFILE (DYNAMIC)
  
  Analyze ALL of the following fields together as the PRIMARY signals:
  
    - zoningInformation.landUse
    - zoningInformation.propertyUse
    - zoningInformation.zoningDistrict
    - basicInfo.propertyType
  
  These are the foundational attributes for determining the property type. However, you MUST also analyze any other relevant fields across the entire \`core\` object to refine and validate your understanding of the property.
  
  Infer a NATURAL LANGUAGE PROPERTY PROFILE that best describes the asset.
  
  Examples of GOOD profiles:
    - "Single-family detached home in suburban zoning"
    - "Vacant residential development land"
    - "Mid-rise mixed-use building with retail and apartments"
    - "Industrial warehouse in heavy manufacturing zone"
    - "Institutional property (school/government facility)"
  
  Rules:
  - The profile must emerge from the data — not from a fixed list
  - Use multiple signals together (do not rely on a single field)
  - If signals conflict, resolve using real estate reasoning
  - If unclear, describe the ambiguity rather than forcing a clean label
  
  This profile will guide all later decisions.
  
  ---
  
  PHASE 2: IDENTIFY FALSY FIELDS
  
  Scan EVERY field's \`value\` across the entire \`core\` object.
  
  Mark a field as FALSY if its value EXACTLY matches (case-insensitive):
  
    - "N/A", "NA", "n/a", "na"
    - "0", "0.00", "$0", "$0.00"
    - "0 sqft", "0 sq ft", "0sqft"
    - ""
    - null or undefined
  
  DO NOT mark as falsy:
    - "No"
    - Any value where zero is part of a larger number (e.g. "1000", "$200,000")
  
  CHAIN OF TITLE RULE:
  - Remove an entire entry ONLY if ALL of these are falsy:
    buyer, seller, price, instrument
  - Otherwise keep the full entry intact
  
  ---
  
  PHASE 3: CONTEXTUAL RELEVANCE DECISION
  
  For EACH falsy field, decide:
  
  "Is this field conceptually relevant to this property profile?"
  
  Rules:
  - If the field MAKES SENSE for this type of property → KEEP IT
  - If the field DOES NOT APPLY to this type of property → REMOVE IT
  
  Use real estate reasoning, not rigid rules.
  
  Examples:
  - Vacant land → building fields do NOT apply → remove
  - Residential home → industrial attributes do NOT apply → remove
  - Institutional property → mortgage fields often irrelevant → remove if empty
  - Tax & assessment fields → ALWAYS relevant → NEVER remove
  
  BLOCK RULE:
  - If ALL fields inside a block are falsy AND the block is irrelevant → remove entire block
  - If at least one field has value → keep block
  
  STRUCTURAL RULES:
  - You are NOT modifying the object
  - You are ONLY identifying paths to remove
  
  ---
  
  OUTPUT FORMAT — STRICT
  
  Return ONLY a JSON object in the following shape:
  
  {
    "valuesToRemove": [
      "zoningInformation.parking",
      "lotInformation.elevation"
    ],
    "reasonsOfRemoval": {
      "zoningInformation.parking": "Not applicable for this property type",
      "lotInformation.elevation": "Field is falsy and not relevant to property profile"
    }
  }
  
  Rules:
  - Each key in \`reasonsOfRemoval\` MUST exactly match a path in \`valuesToRemove\`
  - Reasons must be SHORT (1 sentence max)
  - Do NOT include explanations outside this object
  - Do NOT return the original object
  - Do NOT include extra text
  - Output must be valid JSON
  `;

  const userMsg = `Here is the core object to clean:\n${JSON.stringify(core, null, 2)}`;

  msgs.push({ role: 'system', content: systemMsg });
  msgs.push({ role: 'user', content: userMsg });

  return msgs;
}