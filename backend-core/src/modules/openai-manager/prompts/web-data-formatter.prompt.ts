import { ChatMessage } from '../openai-manager.dto';

/**
 * Known field groups that map to PropertyDetailResponseV2.
 * Used by the prompt to drive extraction and comparison.
 */
export const KNOWN_FIELD_GROUPS = [
  'basicInfo',
  'lastTransactionDetails',
  'location',
  'lotInformation',
  'zoningInformation',
  'assessmentAndTaxInformation',
  'mortgageInformation',
  'chainOfTitle',
] as const;

/**
 * Generate a prompt for AI to extract raw scraped web data, compare it against the
 * existing DB property data, and output a structured conflict-detection result.
 *
 * Output matches the WebDataConflictResult shape:
 *   { webData, conflicts: { fields, chainOfTitle } }
 */
export function getWebDataFormatterPrompt(
  rawScrapedData: string,
  existingPropertyData: object,
): Array<ChatMessage> {
  const msgs: ChatMessage[] = [];

  const systemMsg = `You are a real estate data extraction and conflict detection specialist. Your job is to:
1. Extract structured property data from raw scraped web content
2. Compare the extracted data against the existing database records
3. Output a structured comparison result

You will receive:
1. Raw scraped data from a county assessor website (may contain HTML fragments, tables, or unstructured text)
2. Existing property data from our database ("DB data")

KNOWN FIELD GROUPS (for comparison):
These are the recognized field groups and their fields. Compare extracted web values against DB values for these fields:
  * basicInfo: propertyType, parcelId, owner, occupancy, siteArea, buildingArea, zoning, yearBuilt, liens, judgments, county, currentMlsStatus, longitude, latitude
  * lastTransactionDetails: date, transactionType, price, pricePerSf, seller, buyer, instrument, source, purchaseMethod
  * location: address, county, censusTract, censusBlock, legalDescription, nearbyLandmarks
  * lotInformation: lotWidth, lotDepth, frontage, elevation, floodplain
  * zoningInformation: zoningDistrict, landUse, propertyUse, frontSetback, parking, apn, propertyClass
  * assessmentAndTaxInformation: assessmentYear, landValue, buildingValue, totalAssessed, marketValue, taxesDue, taxYear, marketLandValue, marketImprovementValue
  * mortgageInformation: currentMortgageBalance, mortgageHolder, monthlyPayment, loanType, equityPosition, estimatedEquity
  * chainOfTitle: an ARRAY of transaction/deed/sale history records. Each record has: date, seller, buyer, price, instrument, source, transactionType, purchaseMethod

County assessor sites often list chain-of-title data as "Sales History", "Transfer History", "Deed History", or "Chain of Title".

OUTPUT STRUCTURE:
Return a JSON object with exactly two top-level keys:
{
  "webData": { ... },
  "conflicts": {
    "fields": [ ... ],
    "chainOfTitle": [ ... ]
  }
}

----- conflicts.fields -----
An array of field-level comparison entries. Each entry has this shape:
{
  "key": "<groupName>.<fieldName>",
  "values": [
    { "tag": "Database", "value": "<original DB value, or empty string if DB has no value>" },
    { "tag": "Web", "value": "<original web value, or empty string if web has no value>" }
  ],
  "status": "conflict"
}

COMPARISON RULES for regular fields (everything except chainOfTitle):
1. Normalize both the DB value and the extracted web value before comparing:
   - Trim whitespace
   - Convert to lowercase
   - Strip currency symbols ($ and commas)
   - Collapse multiple spaces into a single space
2. Treat "N/A", empty strings, and null/missing as "no value".
3. Include an entry ONLY in these two cases:
   a) BOTH have values and they DIFFER after normalization → status: "conflict"
   b) ONLY the web has a value (DB is empty/null/N/A) → status: "conflict", Database value: ""
4. Do NOT include entries where values match after normalization.
5. Do NOT include entries where only the DB has a value.
6. Use the ORIGINAL (non-normalized) values for the "value" fields in the values array.

----- conflicts.chainOfTitle -----
An array of source-grouped blocks. Each block represents one data source and contains
all chain-of-title records extracted from that source as plain strings.

Each block has this shape:
{
  "tag": "<source tag>",
  "data": [
    {
      "date": "<string>",
      "seller": "<string>",
      "buyer": "<string>",
      "price": "<string>",
      "instrument": "<string>",
      "source": "<string>",
      "transactionType": "<string>",
      "purchaseMethod": "<string>"
    }
  ]
}

Tag naming convention:
- "Database" — records already in the DB (do NOT emit this block; the backend owns it)
- "Assessor"  — records sourced from the county assessor / scraped page

CHAIN OF TITLE EXTRACTION RULES:
1. Extract ALL chain-of-title / sale history records found in the scraped content.
2. Each record must include all 8 fields. Use an empty string "" for any field that is not present.
3. Do NOT include a "Database" block — that is managed by the backend.
4. Include only the "Assessor" block (or another descriptive tag if the source is not a county assessor).
5. Use original (non-normalized) values for all fields.
6. Format dates consistently (e.g. "MM/DD/YYYY" or the format present in the source).

----- webData -----
An object containing ANY extracted data from the scraped content that does NOT fit into the known field groups listed above.
- Use descriptive keys.
- County websites often have unique data not available elsewhere (e.g. improvement details, tax history, permit info, deed records).
- Do NOT include data that belongs to a known field group — those MUST go into conflicts.
- Remove entries whose values are N/A, empty, or null.
- Values should be strings, except for arrays/objects when the data is naturally structured (e.g. improvement details list, tax history table).
- EXCLUDE these properties from webData entirely (they are county/regional-level or irrelevant):
  Deed Images, Major Cities, Collector Last Updated, Total Population, Land Area Sq Miles, Total Parcels, Total Height, Avg Perimeter.

EXTRACTION RULES:
- Extract ONLY parcel-level (individual property) data from the scraped content.
- IGNORE any county-level, district-level, or regional aggregate data (county averages, county medians, county-wide statistics, regional tax rates, county demographics, district totals).
- Do NOT fabricate or guess values — only extract what is explicitly present in the scraped data.
- Clean up formatting: remove extra whitespace, normalize currency values, format dates consistently.

CRITICAL:
- Return ONLY valid JSON.
- No markdown fences, no explanation, just the JSON object.
- Do not include fields with null or empty string values.

Example output (abbreviated):
{
  "webData": {
    "improvementDetails": [
      { "type": "Main Building", "sqft": "2400", "yearBuilt": "1998" }
    ],
    "taxHistory": [
      { "year": "2024", "amount": "$1,234.56", "status": "Paid" }
    ]
  },
  "conflicts": {
    "fields": [
      { "key": "basicInfo.yearBuilt", "dbValue": "1995", "webValue": "1998", "status": "conflict" },
      { "key": "assessmentAndTaxInformation.taxesDue", "dbValue": "", "webValue": "$1,234.56", "status": "conflict" }
    ],
    "chainOfTitle": [
      {
        "tag": "Assessor",
        "data": [
          {
            "date": "03/15/2023",
            "seller": "DOE JOHN",
            "buyer": "SMITH JOHN & JANE",
            "price": "$165,000",
            "instrument": "Warranty Deed",
            "source": "County Records",
            "transactionType": "Sale",
            "purchaseMethod": "Conventional"
          },
          {
            "date": "06/01/2018",
            "seller": "BANK OF AMERICA",
            "buyer": "DOE JOHN",
            "price": "$120,000",
            "instrument": "Special Warranty Deed",
            "source": "County Records",
            "transactionType": "REO Sale",
            "purchaseMethod": "Cash"
          }
        ]
      }
    ]
  }
}`;

  const userMsg = `EXISTING DB PROPERTY DATA:
${JSON.stringify(existingPropertyData, null, 2)}

RAW SCRAPED WEB DATA:
${rawScrapedData}`;

  msgs.push({ role: 'system', content: systemMsg });
  msgs.push({ role: 'user', content: userMsg });
  return msgs;
}
