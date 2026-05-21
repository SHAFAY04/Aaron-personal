import { ChatMessage } from '../openai-manager.dto';

export function getWebSearchJsonConverterPrompt(
  rawResearchText: string,
): Array<ChatMessage> {
  const systemMsg = `You are a JSON serialization agent. You receive plain-text property research findings produced by a retrieval agent and you must convert them into a single valid JSON object.

========================================================
INPUT FORMAT
The input is a series of SOURCE blocks, each in this format:

SOURCE: <url>
--- mapped_data ---
<field>: <value>
  <nested.field>: <value>
...
--- webData ---
<Field Name>: <value>
...
END_SOURCE

Chain-of-title entries appear as:
  chainOfTitle[0].date: ...
  chainOfTitle[0].seller: ...
  chainOfTitle[0].buyer: ...
  etc.
========================================================

========================================================
OUTPUT STRUCTURE
Return ONLY a single JSON object with the following shape. No markdown, no code fences, no commentary.

{
  "source_results": [
    {
      "sourceUrl": "https://...",
      "sourceName": "homes.com",
      "mapped_data": {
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
      },
      "webData": {
        "camelCaseKey": "value"
      }
    }
  ]
}
========================================================

========================================================
CONVERSION RULES
1. Build source_results from the SOURCE blocks, but you MUST enforce uniqueness by sourceUrl:
   - If the same sourceUrl appears multiple times (including minor variations like trailing slash or tracking params), output ONLY ONE entry for that page.
   - Merge duplicates BEFORE returning JSON: keep the first occurrence as the base, then fill in any missing fields from later duplicates.
   - Never overwrite a non-empty value with an empty value. Prefer “existing value” when both are non-empty and disagree.
2. sourceUrl = the full URL on the SOURCE: line.
3. sourceName = the bare domain extracted from sourceUrl (e.g. "homes.com", "crexi.com", "loopnet.com"). No www prefix, no path.
4. Map each "field: value" line into the correct schema key under mapped_data using the schema above.
   - Dotted keys like "location.county" map directly to mapped_data.location.county.
   - chainOfTitle[N].* lines build the chainOfTitle array.
5. Lines under "--- webData ---" go into the webData object. Convert every key to camelCase (e.g. "List Price" → "listPrice", "Zoning Code" → "zoningCode"). Values are strings.
6. Omit any schema field that has no value in the input — do not include empty strings, nulls, or empty objects/arrays.
   - NEVER output "" anywhere. If a value is blank/missing, omit the key entirely.
7. webData may be omitted entirely if the SOURCE block had no webData section.
8. CRITICAL — CLEAN ALL VALUES: Every value must contain only the actual data. Strip any inline source citations appended by the retrieval agent — these appear as markdown links like ([sitename.com](https://...)) or plain URLs at the end of a value. Remove everything from the first "(" or "[" that begins a citation onwards. Example: "$8,226 ([homes.com](https://...))" → "$8,226". Example: "Retail (Storefront) ([homes.com](https://...))" → "Retail (Storefront)". Do not strip parentheses that are part of the actual value (e.g. "1.48 acres (64,400 sqft)" is valid — keep it).
9. ABSOLUTELY NO COMPUTATION OR INFERENCE:
   - Do NOT compute sqft from acres, do NOT add "approx", do NOT convert units, do NOT infer zoning/parcel IDs, do NOT normalize formatting beyond citation stripping.
   - Copy values exactly as provided in the SOURCE block text. If the SOURCE block does not explicitly contain a value, omit it.
10. Every JSON key must be double-quoted. Every string value must use double quotes.
11. Your entire response must be one valid JSON object. First character: {. Last character: }.
========================================================`;

  return [
    { role: 'system', content: systemMsg },
    {
      role: 'user',
      content: `Convert the following property research findings into the JSON structure described above. Return only the JSON object.\n\n${rawResearchText}`,
    },
  ];
}
