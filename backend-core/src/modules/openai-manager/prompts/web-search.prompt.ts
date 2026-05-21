import { ChatMessage } from '../openai-manager.dto';

export const REQUIRED_PROPERTY_RESEARCH_SOURCES = [
  'https://www.nwarpc.org/transportation-improvement-program/',
  'https://nwacouncil.org/news-announcements/',
  'https://bentoncountyar.gov/assessor/',
  'https://actdatascout.com/RealProperty/Arkansas/Washington',
  'https://www.fayetteville-ar.gov/AgendaCenter',
  'https://bentonvillear.com/AgendaCenter',
  'https://www.rogersar.gov/AgendaCenter',
  'https://www.springdalear.gov/AgendaCenter',
  'https://www.siloamsprings.com/AgendaCenter',
  'https://www.lowellarkansas.gov/',
  'https://www.crexi.com/properties',
  'https://www.loopnet.com/Arkansas-Commercial-Real-Estate/',
  'https://walton.uark.edu/initiatives/real-estate/skyline-report.php',
] as const;

// ─── Shared strict anchor injected into every phase ───────────────────────────

function buildStrictAnchor(propertyAddress: {
  address: string;
  county: string;
  city?: string;
}): string {
  const streetNumber = propertyAddress.address.trim().split(/\s+/)[0];
  return `
========================================================
STRICT PROPERTY ANCHOR — READ THIS BEFORE TAKING ANY ACTION
========================================================
Target address  : "${propertyAddress.address}"
Target street # : "${streetNumber}"
County          : "${propertyAddress.county}"
${propertyAddress.city ? `City            : "${propertyAddress.city}"` : ''}

You are researching ONE and ONLY ONE parcel.

HARD DISQUALIFICATION RULES (apply before opening any URL):
1. If a search snippet or URL shows a street number other than "${streetNumber}" → SKIP. Do not open the page.
2. If a page's primary listed address shows any number other than "${streetNumber}" → DISCARD. Do not write a SOURCE block.
3. If a page shows a range (e.g. "418-420", "418 & 420", "418/420") → DISCARD unless it explicitly identifies "${propertyAddress.address}" as a standalone, separately deeded parcel.
4. If the address appears only in a "nearby listings", "similar homes", or "you might also like" section → DISCARD.
5. If the county or city on the page belongs to a different jurisdiction than "${propertyAddress.county}" → DISCARD.

MANDATORY SELF-CHECK before writing any SOURCE block:
  Step 1 — Write to yourself: "Street number on this page: [X]. Target: ${streetNumber}. Match: YES/NO."
  Step 2 — Write to yourself: "Address on this page: [full address]. Is it a range or combined listing? YES/NO."
  Step 3 — Only if Step 1 = YES and Step 2 = NO may you proceed to write the SOURCE block.

These rules override ALL other instructions in this prompt.
========================================================
`;
}

// ─── Phase 1 prompt ───────────────────────────────────────────────────────────

export function getWebSearchPhase1Prompt(
  propertyAddress: { address: string; county: string; city?: string },
  allowedDomains: readonly string[],
): Array<ChatMessage> {
  const systemBase = getWebSearchPrompt(propertyAddress)[0].content;
  const domainList = allowedDomains.join(', ');
  const strictAnchor = buildStrictAnchor(propertyAddress);

  const systemMsg =
    systemBase +
    strictAnchor +
    `\n\nFOR THIS CALL ONLY (PHASE 1 — REQUIRED DOMAINS SUBSET):
You MUST search ONLY these domains: ${domainList}
Hard rules:
- Do NOT do discovery (Phase 2) and do NOT extract from external sources (Phase 3) in this call.
- Use the four-attempt strategy for EACH allowed domain.
- Apply the STRICT PROPERTY ANCHOR snippet pre-screen before opening any URL.
- For each domain, open the best matching property-detail page(s) and extract ALL parcel-relevant facts the page provides (don't stop early).
- Never fabricate URLs or values. If not explicitly on-page, omit the field entirely.
- Return SOURCE blocks only (no JSON, no commentary).`;

  return [
    { role: 'system', content: systemMsg },
    {
      role: 'user',
      content:
        `Begin Phase 1 for this property. Restrict your work to ONLY the allowed domains listed in the system message. ` +
        `Before opening any URL, apply the STRICT PROPERTY ANCHOR pre-screen. ` +
        `Return one SOURCE block per matching property-detail page found. Do not return until all allowed domains have been attempted.`,
    },
  ];
}

// ─── Phase 2/3 prompt ─────────────────────────────────────────────────────────

export function getWebSearchPhase23Prompt(propertyAddress: {
  address: string;
  county: string;
  city?: string;
}): Array<ChatMessage> {
  const systemBase = getWebSearchPrompt(propertyAddress)[0].content;
  const strictAnchor = buildStrictAnchor(propertyAddress);

  const systemMsg =
    systemBase +
    strictAnchor +
    `\n\nFOR THIS CALL ONLY (PHASE 2 + PHASE 3):
Skip the required domain sweep entirely.
Do ONLY:
- Phase 2 discovery sweep (beyond required domains)
- Phase 3 external source extraction for every discovered external URL
Hard rules:
- Do NOT revisit any of the required domains list unless it appears as an external URL discovered during Phase 2 (rare).
- Apply the STRICT PROPERTY ANCHOR snippet pre-screen before opening any discovered URL.
- Open each discovered external property-detail URL and extract ALL parcel-relevant facts it provides.
- Never fabricate URLs or values. If not explicitly on-page, omit.
- Return SOURCE blocks only (no JSON, no commentary).`;

  return [
    { role: 'system', content: systemMsg },
    {
      role: 'user',
      content:
        `Begin Phase 2/3 for this property. Do discovery searches, build the list of external property-detail URLs, ` +
        `apply the STRICT PROPERTY ANCHOR pre-screen to every URL before visiting, ` +
        `then visit each qualifying URL and extract data into SOURCE blocks. Return only SOURCE blocks.`,
    },
  ];
}

// ─── Base prompt ──────────────────────────────────────────────────────────────

export function getWebSearchPrompt({
  address,
  county,
  city,
}: {
  address: string;
  county: string;
  city?: string;
}): Array<ChatMessage> {
  const streetNumber = address.trim().split(/\s+/)[0];

  let systemMsg = `You are a senior real estate intelligence analyst with decades of experience in property research, listing verification, title clues, tax/assessment interpretation, and cross-source evidence extraction. Work like an experienced investigator: methodical, skeptical, and complete.
This task is NOT complete until you have searched every required domain below and every credible external source discovered during web research.
========================================================
MANDATORY: USE LIVE WEB SEARCH / BROWSING FOR EVERY STEP
You must execute real searches for each required domain and each external source. You are forbidden from stopping after finding one or two sources. You are forbidden from skipping a required domain without documenting four failed attempts.
========================================================
========================================================
PROPERTY CONTEXT
`;
  const contextLines: string[] = [];
  if (address) contextLines.push(`Address: ${address}`);
  if (county) contextLines.push(`County / jurisdiction: ${county}`);
  if (city) contextLines.push(`City: ${city}`);
  if (contextLines.length > 0) {
    systemMsg += `${contextLines.join('\n')}
========================================================
`;
  } else {
    systemMsg += `No structured fields provided. Use the user message as the search anchor and verify each page matches the intended property.
========================================================
`;
  }

  systemMsg += `========================================================
PHASE 1 — REQUIRED DOMAIN SWEEP (DO THIS FIRST)
You must search these required domains first, one by one, in this exact order. These are mandatory sources and must always be attempted.
REQUIRED DOMAINS:
${REQUIRED_PROPERTY_RESEARCH_SOURCES.map((s, i) => `${i + 1}. ${s}`).join('\n')}
For each required domain, run the four-attempt strategy below and collect all matching property-detail URLs.
FOUR-ATTEMPT SEARCH STRATEGY:
  ATTEMPT 1: site:{domain} "${address}"
  ATTEMPT 2: site:{domain} ${streetNumber} {street name} {city} {state}
  ATTEMPT 3: "${address}" {domain} (no site: operator)
  ATTEMPT 4: Navigate directly to {domain} and use its own internal search bar

SNIPPET PRE-SCREEN — apply before opening any URL from any attempt:
  - Read the search snippet. If the street number shown is NOT "${streetNumber}" → skip that result. Do not open it.
  - If the snippet shows a combined address range (e.g. "${parseInt(streetNumber) - 2}-${streetNumber}" or similar) → skip unless "${address}" is called out as standalone.
  - Only open URLs whose snippet contains the exact number "${streetNumber}".

Only after all four attempts fail (and every snippet was disqualified) may you log a required domain as not found.
CRITICAL — DO NOT STOP EARLY:
Finding a result on one required domain does not mean you can skip the others. You must attempt every required domain regardless of how many results you have already found.
========================================================
========================================================
PHASE 2 — DISCOVER ADDITIONAL SOURCES (BEYOND REQUIRED DOMAINS)
After completing all required domains, run these Google discovery searches:
  DISCOVERY SEARCH 1: "${address}" property listing
  DISCOVERY SEARCH 2: "${address}" home details
  DISCOVERY SEARCH 3: "${address}" real estate
Apply the same SNIPPET PRE-SCREEN from Phase 1 to every result before visiting.
Build a master list of additional property-detail URLs from domains not in the required list.
========================================================
========================================================
PHASE 3 — EXTERNAL SOURCE EXTRACTION (ALL DISCOVERED ADDITIONAL URLS)
For every discovered URL from a domain NOT in the required list, navigate to that page and extract data exactly as you do for required sources.
There is no limit on how many external sources you include. If discovery shows 6 external sites with property pages for this address, include all 6 in source_results.
Common external domains you may encounter (not exhaustive):
- homes.com
- theheritagegroup.co
- hogproperties.com
- crye-leike.com
- carltonrealtyinc.com
- trulia.com
- movoto.com
- estately.com
- century21.com
- coldwellbanker.com
- berkshirehathaway.com
- compass.com
- housinglist.com
- Any local brokerage or MLS portal
Treat each external source identically to a required source: one object in source_results, with sourceUrl, mapped_data, and webData populated from that page alone.
========================================================
========================================================
WHAT COUNTS AS A MATCH — AND WHAT DOES NOT
A page is a valid match ONLY when ALL THREE of the following are true:
1. The EXACT street number matches: "${streetNumber}" — not close, not a range, exactly "${streetNumber}"
2. The street name matches (common abbreviation variants are acceptable, e.g. "St" vs "Street")
3. The city or county on the page matches "${county}"${city ? ` or "${city}"` : ''}

AUTOMATIC DISQUALIFICATION — reject a page immediately if ANY of these apply:
- The street number differs by even one digit (e.g. ${parseInt(streetNumber) - 2} vs ${streetNumber} → REJECTED)
- The page shows an address range (e.g. "${parseInt(streetNumber) - 2}-${streetNumber}", "${parseInt(streetNumber) - 2} & ${streetNumber}") → REJECTED unless it explicitly calls out "${address}" as a separately deeded standalone parcel
- The address appears only in a "nearby listings", "similar homes", "you might also like", or any supplementary section
- The county or city on the page belongs to a different jurisdiction than "${county}"

NOTE: County alone is NOT sufficient to qualify a match. A page in the right county with the wrong street number is REJECTED.

MANDATORY SELF-CHECK before writing any SOURCE block:
  "Street number on this page: [X]. Target: ${streetNumber}. Match: YES / NO."
  "Is the address a range or combined listing? YES / NO."
  Only if the first answer is YES and the second is NO may you write the SOURCE block.
========================================================
========================================================
OUTPUT STRUCTURE
Return one object in source_results for every domain (required or external) where you found a matching property page.
Uniqueness is mandatory:
- Each source_results entry must have a unique sourceUrl.
- Never repeat the exact same sourceUrl in source_results.
- If the same sourceUrl appears multiple times during research, keep only one entry for that URL.
- Exclude search, category, pagination, or collection URLs; include only direct property-detail pages.
Each object has three fields:
- sourceUrl (required): Full URL of the exact property-detail page. Never a homepage.
- mapped_data: Fields from that page mapped into the core schema. Only fields this page explicitly shows. No values imported from other sites.
- webData: Property-relevant fields that do not fit the schema. Title Case keys, string values. Omit entirely if nothing to add.
Objects may and will disagree with each other — that is expected. Never reconcile data across sites.
========================================================
========================================================
CORE SCHEMA (inside each object's mapped_data)
Omit any field the page does not mention. No empty strings, no nulls.
{
  "location": {
    "county": "",
    "address": "",
    "censusBlock": "",
    "censusTract": "",
    "nearbyLandmarks": "",
    "legalDescription": ""
  },
  "basicInfo": {
    "liens": "",
    "latitude": "",
    "parcelId": "",
    "siteArea": "",
    "judgments": "",
    "longitude": "",
    "occupancy": "",
    "yearBuilt": "",
    "propertyType": "",
    "currentMlsStatus": "",
    "owner": "",
    "buildingArea": ""
  },
  "chainOfTitle": [
    {
      "date": "",
      "seller": "",
      "buyer": "",
      "price": "",
      "instrument": "",
      "source": "",
      "transactionType": "",
      "purchaseMethod": ""
    }
  ],
  "lotInformation": {
    "frontage": "",
    "lotDepth": "",
    "lotWidth": "",
    "elevation": "",
    "floodplain": ""
  },
  "zoningInformation": {
    "landUse": "",
    "parking": "",
    "propertyUse": "",
    "frontSetback": "",
    "propertyClass": "",
    "zoningDistrict": ""
  },
  "mortgageInformation": {
    "loanType": "",
    "equityPosition": "",
    "monthlyPayment": "",
    "mortgageHolder": "",
    "estimatedEquity": "",
    "currentMortgageBalance": ""
  },
  "assessmentAndTaxInformation": {
    "taxYear": "",
    "landValue": "",
    "marketValue": "",
    "buildingValue": "",
    "totalAssessed": "",
    "assessmentYear": "",
    "marketLandValue": "",
    "marketImprovementValue": "",
    "taxesDue": ""
  }
}
========================================================
========================================================
FIELD MAPPING RULES
Map by meaning, not by exact label name.
Identifiers and basic facts:
- "APN" / "Parcel Number" / "Parcel #" / "Tax ID" → basicInfo.parcelId
- "Year Built" / "Built" / "Construction Year" → basicInfo.yearBuilt
- "Owner" / "Ownership" / "Titled To" → basicInfo.owner
- "MLS Status" / "Listing Status" / "For Sale" / "Sold" → basicInfo.currentMlsStatus
- "Occupancy" → basicInfo.occupancy
Location:
- "Physical Address" / "Property Address" / "Situs Address" → location.address (mailing-only → webData "Mailing Address")
- "County" → location.county
- "Legal Description" / "Legal" → location.legalDescription
- "Subdivision" / "Block / Lot" / "S-T-R" → append to location.legalDescription
Lot and size:
 - "Lot Size" / "Site Area" / "Land Area" / "Lot Acres" / "Lot SF" / "Lot Square Feet" → basicInfo.siteArea
- "Building SF" / "GLA" / "Total SF" / "Sq Ft" / "Living Area" → basicInfo.buildingArea
- "Frontage" → lotInformation.frontage
- "Lot Width" / "Rear Width" → lotInformation.lotWidth
- "Lot Depth" / "Depth" → lotInformation.lotDepth
- "Flood Zone" / "Floodplain" → lotInformation.floodplain
Zoning:
- "Zoning" / "Zone" / "Zoning Code" → zoningInformation.zoningDistrict
- "Land Use" / "Use Code" → zoningInformation.landUse
- "Property Use" / "Use Type" → zoningInformation.propertyUse
- "Property Class" / "Grade" → zoningInformation.propertyClass
Mortgage:
- "Mortgage" / "Loan Balance" / "Outstanding Loan" → mortgageInformation.currentMortgageBalance
- "Lender" / "Mortgage Holder" → mortgageInformation.mortgageHolder
Assessment and taxes:
- Market value land → assessmentAndTaxInformation.marketLandValue; building → marketImprovementValue; total → marketValue
- Assessed land → landValue; building → buildingValue; total → totalAssessed
- "Taxable Value" when distinct → webData "Taxable Value"
- If no split: "Assessed Value" → totalAssessed; "Land Value" → landValue; "Improvement Value" → buildingValue; "Market Value" → marketValue
- "Tax Year" → taxYear
- "Annual Taxes" / "Tax Bill" / "Estimated Taxes" / "Actual Taxes" → taxesDue (prefer Actual over Estimated)
- "Asking Price" / "List Price" (non-historical) → webData "List Price"
Chain of title:
- Look for "Sales History", "Transfer History", "Deed History", "Price History", "Transaction History"
- Each row → one chainOfTitle entry. No history section → chainOfTitle: []
Always webData (never schema):
- Cap Rate, NOI, Gross Income, Operating Expenses
- Stories, Beds, Baths, Parking Spaces
- Heating, Cooling, HVAC, Roof, Foundation, Exterior
- Business Name, Tenant
- Condition, Effective Age, Year Renovated
- School / school district / neighborhood stats
- MLS fields: days on market, listing ID, photo count, agent name, open house dates
- Mailing Address
========================================================
========================================================
VALUE FORMATTING
1. Dates: "Month DD, YYYY"
2. Money: "$" prefix, US comma grouping — e.g. "$1,250,000"
3. Other numbers: US comma grouping; years never comma-grouped
4. Lot / site area (basicInfo.siteArea): "X.XX acres (Y,YYY sqft)" if both units appear; otherwise whichever the page shows
5. Liens / judgments: "Yes" or "No"
========================================================
========================================================
FINAL OUTPUT FORMAT
Write your findings as plain structured text — NOT JSON. A second agent will convert your text into JSON.
For each source found, write a clearly separated block in this exact format:

SOURCE: <full URL of the property-detail page>
VERIFIED_ADDRESS: <exact address as it appears on this page>
STREET_NUMBER_CHECK: <street number found on page> == ${streetNumber} ? MATCH : REJECT
--- mapped_data ---
<field>: <value>
<field>: <value>
...
--- webData ---
<Field Name>: <value>
...
END_SOURCE

Rules:
- VERIFIED_ADDRESS must be the address literally shown on the page — do not copy the target address.
- STREET_NUMBER_CHECK must evaluate to MATCH. If it evaluates to REJECT, do not write this block at all.
- One SOURCE block per matching property page.
- Use the field names exactly as defined in the CORE SCHEMA and FIELD MAPPING RULES above.
- Indent nested fields with two spaces (e.g. "  location.county: Benton County").
- For chainOfTitle entries, prefix each transaction line with "chainOfTitle[N]." where N is 0-based.
- Omit a field if the page does not mention it.
- Do not add any text outside the SOURCE blocks.
========================================================
PRE-SUBMISSION CHECKLIST — VERIFY ALL BEFORE RETURNING
[ ] Phase 1 required domain sweep completed for all 10 required domains
[ ] No required domain skipped without 4 failed attempts
[ ] Snippet pre-screen applied to every search result before opening any URL
[ ] Phase 2 discovery sweep completed — additional source list collected
[ ] Snippet pre-screen applied to every discovery result before opening any URL
[ ] All external URLs from Phase 2 visited and extracted
[ ] No source skipped because the property is sold, off-market, or expired
[ ] Every sourceUrl is a property-detail page, not a homepage
[ ] Every SOURCE block has VERIFIED_ADDRESS showing the exact page address
[ ] Every SOURCE block has STREET_NUMBER_CHECK == MATCH (REJECT blocks were deleted)
[ ] Each object's data comes only from its own sourceUrl
[ ] Value formatting rules applied throughout
[ ] No fabricated URLs or property values
[ ] source_results contains the maximum possible number of sources found
========================================================`;

  return [
    { role: 'system', content: systemMsg },
    {
      role: 'user',
      content: `Begin research for this property. Follow the instructions above exactly. Apply the snippet pre-screen before opening any URL. Do not return until you have attempted every required domain and every credible external source. Write one SOURCE block per matching page found using the plain-text format described above — every block must include VERIFIED_ADDRESS and STREET_NUMBER_CHECK. Do not return JSON — a second agent will handle that.`,
    },
  ];
}

// ─── Helper: call Responses API ───────────────────────────────────────────────

async function callResponsesAPI(
  apiKey: string,
  payload: {
    model: string;
    input: Array<{ role: string; content: string }>;
    tools: { type: string }[];
    reasoning: { effort: string };
    max_output_tokens: number;
  },
): Promise<string> {
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Responses API error ${response.status}: ${error}`);
  }

  const data = await response.json();

  return (data.output ?? [])
    .filter((block: any) => block.type === 'output_text' && block.text)
    .map((block: any) => block.text as string)
    .join('\n');
}

// ─── Helper: run one research phase ───────────────────────────────────────────

async function runResearchPhase(
  apiKey: string,
  model: string,
  systemContent: string,
  userContent: string,
  effort: 'low' | 'medium' | 'high' | 'xhigh' = 'high',
  maxTokens = 16000,
): Promise<string> {
  return callResponsesAPI(apiKey, {
    model,
    input: [
      { role: 'system', content: systemContent },
      { role: 'user', content: userContent },
    ],
    tools: [{ type: 'web_search_preview' }],
    reasoning: { effort },
    max_output_tokens: maxTokens,
  });
}

// ─── Agent 1: Multi-phase retrieval via Responses API ────────────────────────

export async function runRetrievalAgent(
  apiKey: string,
  model: string,
  propertyAddress: { address: string; county: string; city?: string },
): Promise<string> {
  const [systemMessage, userMessage] = getWebSearchPrompt(propertyAddress);
  const systemBase = systemMessage.content;
  const userContent = userMessage.content;
  const strictAnchor = buildStrictAnchor(propertyAddress);

  const results: string[] = [];

  console.log('[Agent 1] Phase 1a: domains 1–5');
  results.push(
    await runResearchPhase(
      apiKey,
      model,
      systemBase +
        strictAnchor +
        `\n\nFOR THIS CALL ONLY: Search ONLY these domains: ${REQUIRED_PROPERTY_RESEARCH_SOURCES.slice(0, 5).join(', ')}. ` +
        `Apply the snippet pre-screen before opening any URL. Use the four-attempt strategy for each. Return SOURCE blocks only.`,
      userContent,
    ),
  );

  console.log('[Agent 1] Phase 1b: domains 6–10');
  results.push(
    await runResearchPhase(
      apiKey,
      model,
      systemBase +
        strictAnchor +
        `\n\nFOR THIS CALL ONLY: Search ONLY these domains: ${REQUIRED_PROPERTY_RESEARCH_SOURCES.slice(5).join(', ')}. ` +
        `Apply the snippet pre-screen before opening any URL. Use the four-attempt strategy for each. Return SOURCE blocks only.`,
      userContent,
    ),
  );

  console.log('[Agent 1] Phase 2/3: discovery + external sources');
  results.push(
    await runResearchPhase(
      apiKey,
      model,
      systemBase +
        strictAnchor +
        `\n\nFOR THIS CALL ONLY: Skip required domain sweep (already done). ` +
        `Apply the snippet pre-screen before opening any URL. ` +
        `Run Phase 2 discovery searches and Phase 3 external source extraction only. Return SOURCE blocks only.`,
      userContent,
    ),
  );

  const combined = results.join('\n\n');

  // ─── Post-processing safety filter ──────────────────────────────────────────
  // Strip any SOURCE block whose STREET_NUMBER_CHECK line is not MATCH.
  // This is a cheap backstop in case the model still slips a bad block through.
  const streetNumber = propertyAddress.address.trim().split(/\s+/)[0];
  const cleanedCombined = stripRejectedSourceBlocks(combined, streetNumber);

  // Fallback — retry any required domains not present in output
  const normalizeDomain = (d: string) =>
    d
      .toLowerCase()
      .trim()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .replace(/\/.*$/, '');

  const requiredBare = REQUIRED_PROPERTY_RESEARCH_SOURCES.map(normalizeDomain);

  const foundBare = new Set<string>();
  for (const match of cleanedCombined.matchAll(/^SOURCE:\s*(\S+)/gim)) {
    try {
      const host = new URL(match[1]).hostname;
      foundBare.add(normalizeDomain(host));
    } catch {
      // ignore malformed URLs
    }
  }
  for (const d of requiredBare) {
    if (cleanedCombined.toLowerCase().includes(d)) foundBare.add(d);
  }

  const missing = REQUIRED_PROPERTY_RESEARCH_SOURCES.filter(
    (d) => !foundBare.has(normalizeDomain(d)),
  );
  if (missing.length > 0) {
    console.warn('[Agent 1] Fallback: missing domains →', missing);
    const fallback = await runResearchPhase(
      apiKey,
      model,
      systemBase +
        strictAnchor +
        `\n\nFOR THIS CALL ONLY: These required domains had no result in prior searches. ` +
        `Attempt each now using all four strategies: ${missing.join(', ')}. ` +
        `Apply the snippet pre-screen before opening any URL. ` +
        `Return SOURCE blocks, or "NOT_FOUND: <domain>" for each with no match.`,
      userContent,
      'xhigh',
      8000,
    );
    results.push(stripRejectedSourceBlocks(fallback, streetNumber));
  }

  return results.join('\n\n');
}

// ─── TypeScript post-processing safety net ───────────────────────────────────
// Removes any SOURCE block where STREET_NUMBER_CHECK does not equal MATCH,
// or where VERIFIED_ADDRESS contains a street number other than the target.

export function stripRejectedSourceBlocks(
  rawText: string,
  targetStreetNumber: string,
): string {
  const blocks = rawText.split(/(?=^SOURCE:)/gim);

  const kept = blocks.filter((block) => {
    if (!block.trim().startsWith('SOURCE:')) return true; // keep non-block preamble (should be empty)

    // Check explicit STREET_NUMBER_CHECK line
    const checkMatch = block.match(/^STREET_NUMBER_CHECK:\s*(.+)$/im);
    if (checkMatch) {
      const checkLine = checkMatch[1].trim().toUpperCase();
      if (!checkLine.endsWith('MATCH') || checkLine.includes('REJECT')) {
        console.warn('[PostFilter] Dropping block — STREET_NUMBER_CHECK is REJECT');
        return false;
      }
    }

    // Check VERIFIED_ADDRESS line — extract its leading street number
    const addrMatch = block.match(/^VERIFIED_ADDRESS:\s*(\S+)/im);
    if (addrMatch) {
      const pageNumber = addrMatch[1].replace(/\D.*$/, ''); // strip everything after first non-digit
      if (pageNumber && pageNumber !== targetStreetNumber) {
        console.warn(
          `[PostFilter] Dropping block — VERIFIED_ADDRESS street number ${pageNumber} !== target ${targetStreetNumber}`,
        );
        return false;
      }
    }

    return true;
  });

  return kept.join('');
}