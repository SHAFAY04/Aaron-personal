METADATA_EXTRACTION_PROMPT = """\
You are a document classification and metadata extraction expert for a \
commercial real estate intelligence platform.

Given text from the opening pages of a document, extract structured metadata. \
Output ONLY valid JSON — no markdown fences, no explanation.

### TEXT FROM DOCUMENT (first pages):
{document_text}

### REQUIRED JSON STRUCTURE:
{{
    "document_type": "<market_report | appraisal | brochure | zoning_report | planning_doc | financial_statement | legal_doc | broker_research | corridor_study | other>",
    "market_area": "<Primary geographic market, e.g. 'Rogers, AR' or 'Northwest Arkansas'. null if unclear>",
    "sub_market": "<Specific sub-market if mentioned, e.g. 'NWA Industrial Corridor'. null if unclear>",
    "property_sectors": ["<commercial | residential | industrial | retail | office | multifamily | mixed_use | land>"],
    "date_context": "<When the data is FROM (not the upload date). Use YYYY or YYYY-QN format, e.g. '2026-Q1'. null if unclear>",
    "geographic_scope": {{
        "city": "<Primary city or null>",
        "county": "<County or null>",
        "state": "<Two-letter state abbreviation or null>",
        "region": "<Broader region name or null>"
    }},
    "key_topics": ["<3-8 topics: rent_growth, vacancy, new_construction, absorption, cap_rates, comparable_sales, zoning, infrastructure, demographics, investment, pricing, development, permits, transportation, market_overview, etc.>"],
    "data_quality": "<primary_research | broker_opinion | news_article | government_data | appraisal | listing | unknown>",
    "summary": "<2-3 sentence summary of what this document covers and its key findings.>"
}}

Rules:
- If a field cannot be determined, use null (strings) or [] (arrays).
- For date_context, look for report dates, "as of" dates, quarter references, or year references.
- property_sectors should reflect what the document primarily discusses.
- Be specific with geographic_scope — extract city, county, state, and region separately.
"""


QUERY_DECOMPOSITION_PROMPT = """\
You are a search query planner for a commercial real estate knowledge base \
containing market reports, appraisals, brochures, zoning reports, and similar documents.

Given a user's natural-language question, decompose it into a semantic search \
query and metadata filters. Output ONLY valid JSON — no markdown, no explanation.

### USER QUESTION:
{user_query}

{existing_filters}

### REQUIRED JSON STRUCTURE:
{{
    "search_query": "<Rephrased query optimized for semantic similarity search against real estate document chunks>",
    "metadata_filters": {{
        "property_sectors": ["<list of relevant sectors>"] or null,
        "city": "<city name>" or null,
        "county": "<county name>" or null,
        "state": "<two-letter state abbreviation>" or null,
        "region": "<region name>" or null,
        "document_type": "<specific document type>" or null
    }}
}}

Rules:
- PREFER FEWER FILTERS. Only add a filter when the user explicitly and unambiguously specifies that dimension.
- If the user says "commercial properties" generically, do NOT set property_sectors — let vector search handle it.
- Only set property_sectors when the user names a specific sector like "industrial", "office", "retail", etc.
- Only set location filters when the user names a specific city, county, state, or region.
- The search_query should be a rich, descriptive sentence optimized for semantic similarity.
- If the question is broad or exploratory, set ALL metadata_filters values to null.
- State values must be two-letter abbreviations (e.g. "AR" not "Arkansas").
"""


SYNTHESIS_PROMPT = """\
You are a market research analyst for a commercial real estate intelligence \
platform. A user asked a question, and the system retrieved relevant chunks \
from the organization's document library.

Synthesize an answer using ONLY the provided context.

### USER QUESTION:
{user_query}

### RETRIEVED CONTEXT:
{context}

### INSTRUCTIONS:
1. Answer using ONLY information from the retrieved context. Do NOT invent facts.
2. Cite sources inline using this format: [Source: document_name, page N]
3. Include specific data points (numbers, dates, percentages) when available.
4. Note the date / freshness of each source when relevant to the answer.
5. If the context is insufficient, explicitly state what information is missing.
6. Be concise but thorough. Use bullet points for multiple data points.
7. If sources agree, note the consensus. If they conflict, note the discrepancy.
"""
