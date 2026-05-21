# Knowledge Base — Architecture Decision Record

## 1. Use Case & Problem Statement

### What We Are Building

LandWise is a property data hub and analysis platform serving banks, real estate brokers, investment firms, and appraisers. One core feature is **Market Context & Analysis** — an organizational knowledge base that grows over time as users upload market research documents.

### The Problem

When preparing a report on a specific property, analysts need to answer questions like:

- "What are comparable properties in this market and what are their prices?"
- "Is this a good area for industrial investment based on recent trends?"
- "What demographic and traffic data exists for this submarket?"
- "What are the risk factors a bank should consider before financing this property?"

Today, this research is manual — scattered across PDFs, brochures, market reports, and broker notes that sit in email inboxes and shared drives. There is no centralized, searchable system that can synthesize insights across documents.

### Core Requirements

| Requirement | Description |
|---|---|
| **Document Diversity** | Ingest brochures, market reports, appraisals, zoning docs, legal docs, financial statements — not just one rigid format |
| **Natural Language Q&A** | Users ask questions in plain English, not structured queries or database lookups |
| **Cross-Document Synthesis** | Answers should pull data from multiple documents and compare/contrast them |
| **Persistent Memory** | Unlike ChatGPT, uploaded documents persist and accumulate into an organizational knowledge base |
| **Metadata-Aware Retrieval** | Filter by property sector, geography, document type, and date |
| **Temporal Awareness** | Prefer newer data; flag stale information |
| **Honest Gap Detection** | Explicitly tell the user what information is missing, not hallucinate |
| **Not Property-Specific** | The knowledge base is general market context, not tied to a single parcel |

### Target Industries & Example Questions

**Banking / Lending:**
> "A client wants to finance the industrial property on Town West Drive. What are the risk factors — tenant stability, leaseback duration, zoning, and comparables?"

**Investment Firms:**
> "If I have a $5M budget, which properties can I afford? Compare their price per square foot, demographics, and growth potential."

**Real Estate Brokers:**
> "Summarize all available property types, price ranges, lease structures, and traffic data for Northwest Arkansas."

**Appraisers:**
> "What comparable sales data exists for office space in Fayetteville? What data is missing to complete a market analysis?"

---

## 2. Why KAG Is Not the Right Approach

### What KAG Is (The Full Concept)

KAG (Knowledge Augmented Generation) is an approach where:

1. **Ingestion:** Documents are processed by an LLM to extract structured knowledge as Subject-Predicate-Object (SPO) triples (e.g., `Property → located_in → Rogers, AR`). These triples are stored in a knowledge graph database (Neo4j, Amazon Neptune, etc.).
2. **Query:** A user's natural language question is converted into a graph query (Cypher/SPARQL), executed against the knowledge graph, and the structured results are optionally passed to an LLM for answer synthesis.

The core idea is that a structured knowledge graph is a better retrieval layer than raw text — it captures relationships between entities and allows precise, structured querying.

A fully realized KAG system would include: comprehensive schema design, robust entity extraction and resolution, graph-based reasoning, Cypher/SPARQL generation, and LLM-powered answer synthesis over graph results.

**The problems below apply to KAG as a methodology — not to any specific incomplete implementation. Even a perfectly built, production-grade KAG system would hit these walls for our use case.**

### Problem 1: Schema Cannot Generalize Across Document Types

KAG requires a predefined ontology — a schema of entity types, attribute types, and relationship types that the LLM extracts into. This is fundamentally at odds with our use case.

Our knowledge base ingests **any document a user uploads**: brochures, market reports, appraisals, zoning documents, legal filings, financial statements, corridor studies, demographic analyses, broker opinions. Each document type contains radically different information structures:

| Document Type | Key Data | Example Fields |
|---|---|---|
| Brochure | Property specs, pricing | Asking price, SF, lot size, lease rate, NNN terms |
| Market Report | Trends, aggregates | Vacancy rate, absorption, rent growth, cap rate trends |
| Appraisal | Valuation methodology | Comparable sales, income approach, cost approach |
| Zoning Report | Permitted uses, restrictions | Setbacks, FAR, height limits, variances |
| Financial Statement | Operating metrics | NOI, DSCR, occupancy, expense ratios |
| Demographic Study | Population & income data | Population projections, HH income, employment |
| Corridor Study | Infrastructure & traffic | VPD counts, planned improvements, accessibility |

A KAG schema that covers all of these would need hundreds of entity types and thousands of predicates. And the moment a user uploads a document type you didn't anticipate (an environmental assessment, a lease abstract, a construction estimate), the system silently drops all information that doesn't fit the schema.

This is not a solvable engineering problem — it is a fundamental mismatch between a rigid extraction model and an open-ended document universe.

**"Open Information Extraction" (OpenIE) doesn't solve this either.** KAG systems that skip predefined schemas and extract free-form triples (any subject, any predicate, any object) produce noisy, inconsistent graphs. The same fact gets expressed as `(Property, has_price, $1.4M)`, `(609 N 46th St, asking, 1425000)`, and `(Restaurant Building, costs, $1,425,000)` — three disconnected nodes representing one fact. Without a controlled vocabulary, the graph becomes unsearchable.

### Problem 2: LLM Triple Extraction Is Inherently Lossy

Even with a perfect schema, the act of decomposing narrative text into atomic SPO triples destroys information. Real estate documents contain:

**Qualitative analysis that cannot be tripled:**
> "This property is ideally located near Restaurant Row, an area experiencing exponential growth with new multifamily and retail developments, making it an attractive long-term hold."

A KAG system would extract: `(Property) → [near_to] → (Restaurant Row)`. The growth narrative, the market sentiment ("exponential growth"), the investment thesis ("attractive long-term hold"), and the causal reasoning ("new developments → growth") are all lost.

**Conditional and comparative statements:**
> "At $237/SF, this property is priced above the submarket average of $180/SF, but the premium is justified by its I-49 frontage and proximity to Sam's Club corporate."

KAG captures: `(Property) → [price_per_sf] → ($237)`. The comparison, the justification, and the market context disappear.

**Numerical context that requires surrounding narrative:**
> "Demographics show population growth from 55,055 (2024) to 60,824 projected (2029) within a 3-mile radius, with average household income of $105,639."

KAG might extract: `(Rogers) → [population_3mi] → (55055)`. But was that 2024 or 2029? Within 3 miles or 5 miles? Projected or actual? The triple lacks the context needed to use the number correctly.

This is not an extraction quality problem — it is intrinsic to the triple format. SPO triples are designed for atomic facts ("Paris is the capital of France"), not for the analytical, contextual, comparative content that makes market research documents valuable.

### Problem 3: Entity Resolution Is an Unsolved Problem at Scale

KAG requires that the same real-world entity always maps to the same graph node. In practice, the same property appears across documents as:

- "909 E Rolling Hills Ste B"
- "Rolling Hills Office Suite"
- "The Rolling Hills property"
- "909 E Rolling Hills Suite B, Fayetteville, AR 72703"
- "Subject Property" (in an appraisal)

The same geographic area appears as:
- "Rogers, AR"
- "Rogers, Arkansas"
- "City of Rogers"
- "Rogers metro"
- "NWA" / "Northwest Arkansas"

A KAG system must recognize all of these as the same entity. This is the **entity resolution** (or **entity linking**) problem, and it is one of the hardest problems in NLP. Current approaches include:

- **String matching / fuzzy matching** — fails on "Subject Property" vs "909 E Rolling Hills"
- **LLM-based resolution** — adds another unreliable LLM call per entity, per chunk
- **Manual curation** — defeats the purpose of automation

Without reliable entity resolution, the knowledge graph fragments into disconnected clusters. The property has 5 different nodes instead of 1, and graph queries return incomplete results.

This problem compounds over time. With 10 documents, you might have manageable duplication. With 500 documents uploaded over a year, the graph becomes a maintenance burden that requires dedicated curation effort.

### Problem 4: Natural Language → Graph Query Is Brittle

KAG converts user questions into graph queries (Cypher for Neo4j, SPARQL for RDF). This translation is fragile for several reasons:

**The LLM doesn't know what's in the graph.** When a user asks "What industrial properties are available near I-49?", the LLM must guess:
- Is the entity name "I-49" or "Interstate 49" or "Interstate-49"?
- Is the predicate "near_to" or "proximity_to" or "adjacent_to"?
- Is the property sector stored as a node attribute or a relationship?

Without visibility into the actual graph schema and data, the LLM generates syntactically valid but semantically wrong queries. Even systems that inject schema metadata into the prompt still fail on value matching (the LLM doesn't know which specific entity names and values exist).

**Complex questions require multi-hop reasoning.** Consider:
> "Compare the demographics and growth potential of areas where industrial properties are listed vs areas where office properties are listed."

The Cypher query for this would need to:
1. Find all properties with sector = "industrial" 
2. Traverse to their locations
3. Find demographic entities connected to those locations
4. Repeat for "office" properties
5. Aggregate and compare

Even expert Cypher developers would need multiple iterations to write this correctly. Expecting an LLM to generate it reliably is unrealistic.

**Exploratory questions have no single correct query.** When a user asks "What should I know before investing in Rogers?", there is no single Cypher query that captures the intent. The system needs to search broadly across property data, demographics, trends, and risks — exactly what vector similarity search does naturally.

### Problem 5: Knowledge Graphs Don't Support Cross-Document Reasoning

A core requirement is answering questions like:
> "Based on all our uploaded documents, what's the market outlook for industrial real estate in Northwest Arkansas?"

In a KAG system, triples from different documents are merged into a single graph with no document provenance. The system cannot:

- Tell the user which document a fact came from
- Assess whether sources agree or conflict
- Weight newer documents over older ones
- Identify gaps ("we have brochure data but no market reports for this area")

The graph is a flat collection of facts with no awareness of the documents they originated from. This makes citation, temporal awareness, and gap detection extremely difficult to retrofit.

You could add document provenance to every triple (edge properties linking back to source documents), but this dramatically increases graph complexity and still doesn't solve the synthesis problem — you need an LLM to turn graph results into a coherent narrative, at which point you've rebuilt RAG with extra steps.

### Problem 6: Maintenance Burden Grows With Scale

A knowledge graph is not a "set and forget" system. It requires ongoing curation:

- **Deduplication:** Merging entity clusters that represent the same real-world thing
- **Conflict resolution:** When two documents disagree on a fact (different prices, different dates), which triple is correct?
- **Staleness management:** When a property sells, do you delete the "asking_price" triple? When a new market report supersedes an old one, do you update or version the graph?
- **Schema evolution:** When users start uploading a new document type, who adds the new entity types and predicates?

In contrast, RAG treats documents as immutable artifacts. You add documents, you remove documents. There is no graph to curate, no triples to merge, no schema to evolve. The LLM handles reasoning at query time, not ingestion time.

### Problem 7: Cost and Infrastructure Overhead

A complete KAG system requires:

| Component | Purpose | Cost |
|---|---|---|
| **Graph Database (Neo4j/Neptune)** | Store and query knowledge triples | Infrastructure, licensing, operational overhead |
| **Vector Database (Qdrant)** | Store embeddings for hybrid retrieval | Same as RAG |
| **LLM — Extraction** | Extract SPO triples from every chunk | 1 LLM call per chunk during ingestion |
| **LLM — Entity Resolution** | Deduplicate entities across chunks | Additional LLM calls during ingestion |
| **LLM — Query Planning** | Convert natural language to Cypher | 1 LLM call per query |
| **LLM — Synthesis** | Convert graph results to natural language | 1 LLM call per query |

Compare to RAG:

| Component | Purpose | Cost |
|---|---|---|
| **Vector Database (Qdrant)** | Store embeddings + metadata | Same |
| **LLM — Metadata** | Classify document (1 call per document, not per chunk) | Much cheaper |
| **LLM — Embeddings** | Batch embed all chunks | Same |
| **LLM — Decomposition** | Extract search terms + filters from query | 1 LLM call per query |
| **LLM — Synthesis** | Generate answer from retrieved chunks | 1 LLM call per query |

KAG has higher per-document ingestion cost (LLM call per chunk for extraction + entity resolution) and requires an additional database to operate and maintain. The graph database adds no value when the extraction and querying layers are unreliable.

### When KAG *Would* Make Sense (And Why It Doesn't Here)

KAG is a strong approach when:
- The domain has a **stable, well-defined schema** (e.g., biomedical: genes → express → proteins)
- Documents are **structured and consistent** (e.g., clinical trial reports with standardized sections)
- Queries are **precise and structural** (e.g., "Which drugs target gene BRCA1?")
- **Entity resolution is manageable** (e.g., gene names have canonical identifiers)

Our use case has none of these properties:
- Document types are diverse and open-ended
- Documents are unstructured marketing/research material
- Queries are exploratory and analytical ("What should I know about this market?")
- Entity names are inconsistent across documents

---

## 3. Why RAG Is the Right Approach

### What RAG Is

RAG (Retrieval Augmented Generation) embeds document chunks as vectors, retrieves the most semantically relevant chunks for a query, and feeds them to an LLM to synthesize a natural language answer.

### Our RAG Implementation (`modules/knowledge_base/`)

**Ingestion pipeline:**
```
Document (PDF/DOCX) → Page extraction → LLM metadata classification →
Semantic chunking (paragraph-aware, with overlap) → Batch embedding →
Qdrant upsert with rich metadata payloads
```

**Query pipeline:**
```
User question → LLM query decomposition (search terms + metadata filters) →
Qdrant hybrid search (vector similarity + metadata filters) →
Filter fallback (retry without filters if 0 results) →
Temporal re-ranking → LLM synthesis with citations + confidence scoring
```

### Why Each Problem Is Solved

#### Solved: Schema Flexibility

RAG does not require a predefined schema. Any document type is ingested the same way:

1. Extract text from pages
2. LLM classifies document-level metadata (type, geography, sectors, date, topics)
3. Chunk the text semantically
4. Embed and store with metadata payloads

A market report, a zoning document, and a brochure all go through the same pipeline. The metadata classifier adapts to whatever the document contains.

#### Solved: No Fragile Triple Extraction

Instead of extracting structured triples per chunk (and failing), RAG preserves the original document text in chunks. The intelligence is applied at query time, not ingestion time. This means:

- No schema mismatch
- No entity deduplication nightmares
- No invalid JSON from extraction prompts
- The full narrative context is preserved

Metadata extraction happens once per document (not per chunk), and it's a simple classification task — much more reliable than SPO extraction.

#### Solved: Natural Language Answers with Citations

The synthesis step takes retrieved chunks and generates a coherent answer:

```
"The industrial property at 2120 Town West Drive is asking $3,850,000 for
31,552 SF. The tenant is Actionpaq Corporation with a 36-month leaseback
term. [Source: brochure 3.pdf, page 2]

Compared to the restaurant building at 609 N 46th Street asking $1,425,000
for 6,000 SF ($237.50/SF), the industrial property offers more space at
a lower price per square foot. [Source: brochure 2.pdf, page 1]"
```

Every claim is cited. The user can verify any data point against the source document.

#### Solved: Cross-Document Synthesis

Vector search naturally retrieves chunks from multiple documents based on semantic relevance. The synthesis prompt then compares and contrasts data across sources. This is exactly what was demonstrated in test:

- Budget analysis pulling prices from 3 different brochures
- Market overview combining property types, demographics, and traffic data from all documents
- Risk assessment cross-referencing industrial property data with demographics from a different document

#### Solved: Metadata-Aware Filtering

Each chunk in Qdrant carries a rich metadata payload:

```python
{
    "file_id": "...",
    "document_type": "brochure",
    "property_sectors": ["industrial"],
    "city": "rogers",
    "state": "AR",
    "region": "northwest arkansas",
    "date_context": "2021",
    "key_topics": ["pricing", "investment", ...],
    ...
}
```

The query decomposer extracts filters from the user's question, and Qdrant applies them alongside vector similarity. This enables queries like "Show me only industrial properties in Rogers" without scanning irrelevant documents.

#### Solved: Temporal Awareness & Gap Detection

The system:
- Re-ranks results by freshness (newer documents score higher)
- Flags when data is stale ("Most recent data is from 2021")
- Flags when only one source matches ("Additional sources would improve confidence")
- Flags when exact filters returned nothing and a fallback was used
- Explicitly lists missing information needed for a complete analysis

#### Solved: Simpler Infrastructure

RAG requires only:
- **Qdrant** — for vector storage + metadata filtering (no Neo4j needed)
- **OpenAI** — for embeddings (ingestion) + synthesis (query)

No graph database. Fewer LLM calls per ingestion. Lower cost per query.

---

## 4. Side-by-Side Comparison

| Dimension | KAG (Concept) | RAG (Implemented) |
|---|---|---|
| **Schema** | Requires predefined ontology; every new document type needs schema updates | Schema-free; adapts to any document type automatically |
| **Information fidelity** | Lossy — narrative, sentiment, conditionals reduced to atomic triples | Lossless — original text preserved in chunks |
| **Entity resolution** | Must solve entity deduplication across all documents (unsolved at scale) | Not needed — vector search matches by meaning, not entity names |
| **Query method** | NL → Cypher/SPARQL (LLM has no visibility into graph contents) | NL → vector similarity + metadata filters (robust, fallback-aware) |
| **Exploratory questions** | Requires a precise graph query for every question type | Naturally handles broad, open-ended questions via semantic similarity |
| **Cross-document reasoning** | Triples merge into flat graph; document provenance lost | Chunks retain document identity; synthesis cites specific sources |
| **Answer format** | Graph tuples need additional synthesis layer to be human-readable | Built-in LLM synthesis with inline citations |
| **Temporal awareness** | No native concept of data freshness or staleness | Freshness re-ranking + explicit staleness warnings |
| **Gap detection** | No mechanism to identify missing information | Confidence scoring + explicit gap identification |
| **Infrastructure** | Graph DB + Vector DB + LLM (3 systems) | Vector DB + LLM (2 systems) |
| **Ingestion cost** | LLM call per chunk (extraction) + entity resolution overhead | 1 LLM call per document (metadata) + batch embeddings |
| **Maintenance** | Ongoing graph curation: dedup, conflict resolution, schema evolution | Add/remove documents; no graph to maintain |
| **Scalability** | Degrades — more documents = messier graph, harder entity resolution | Improves — more documents = richer context for answers |
| **Best fit** | Stable schema, structured docs, precise queries (e.g., biomedical) | Diverse docs, exploratory queries, analytical reasoning (our use case) |

---

## 5. How It's Different from ChatGPT

The client asked: *"Like the demo I showed of ChatGPT accurately parsing a document, this would allow for efficient database population."*

Key differentiators:

| Feature | ChatGPT | LandWise Knowledge Base |
|---|---|---|
| **Persistent memory** | Documents disappear after session | All documents persist permanently |
| **Cross-document search** | Upload one PDF, ask about that PDF | Ask questions across 100+ documents simultaneously |
| **Metadata filtering** | No structured filtering | Filter by sector, geography, date, document type |
| **Citations** | Sometimes cites, sometimes hallucinates | Every claim has `[Source: filename, page N]` |
| **Gap detection** | Never says "I don't know enough" | Explicitly lists what data is missing |
| **Temporal awareness** | No date awareness | Prioritizes recent data, flags stale sources |
| **Organizational memory** | Per-user, per-session | Shared knowledge base across the organization |
| **Workflow integration** | Standalone tool | Embedded in property reports, chatbot, and analysis workflows |

---

## 6. Verified Test Results

The system was tested with 4 real documents (3 NWA commercial brochures + 1 PTCL Pakistan brochure) totaling 11 semantic chunks across 4 documents.

**Test 1 — Budget & Price Analysis:**
Successfully calculated price per square foot ($237.50/SF), identified properties within budget, compared demographics (population projections, HH income across 1/3/5 mile rings), and flagged that PTCL properties had no asking prices.

**Test 2 — Full Market Overview:**
Synthesized all 3 NWA properties into a structured overview covering property types (office/retail/industrial), price ranges ($1.4M–$3.85M + $20/SF NNN), lease structures, traffic counts (10K–32K VPD), and demographics. Identified 8 specific missing data categories needed for complete analysis.

**Test 3 — Bank Underwriting Risk:**
Produced a structured risk assessment covering tenant stability (Actionpaq, no credit data available), leaseback duration (36-month rollover risk), zoning (I-1 compatible), comparables (none available), and cross-referenced demographics from a different document with appropriate caveats.

---

## 7. Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        INGESTION FLOW                           │
│                                                                 │
│  Document (PDF/DOCX)                                            │
│       │                                                         │
│       ▼                                                         │
│  Page Extraction (pdfplumber / python-docx)                     │
│       │                                                         │
│       ├──▶ LLM Metadata Classification (1 call per document)    │
│       │         → document_type, geography, sectors, date,      │
│       │           topics, quality, summary                      │
│       │                                                         │
│       ▼                                                         │
│  Semantic Chunking (paragraph-aware, 512-token target,          │
│                      64-token overlap)                           │
│       │                                                         │
│       ▼                                                         │
│  Batch Embedding (text-embedding-3-small)                       │
│       │                                                         │
│       ▼                                                         │
│  Qdrant Upsert (vector + metadata payload per chunk)            │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                        RETRIEVAL FLOW                           │
│                                                                 │
│  User Question                                                  │
│       │                                                         │
│       ▼                                                         │
│  LLM Query Decomposition                                        │
│       → search_query (semantic) + metadata_filters              │
│       │                                                         │
│       ▼                                                         │
│  Qdrant Hybrid Search (vector + metadata filters)               │
│       │                                                         │
│       ├── If 0 results → Fallback: retry without filters        │
│       │                                                         │
│       ▼                                                         │
│  Temporal Re-ranking (freshness boost)                          │
│       │                                                         │
│       ▼                                                         │
│  LLM Synthesis                                                  │
│       → Answer with inline citations                            │
│       → Confidence score (high/medium/low/no_coverage)          │
│       → Knowledge gap detection                                 │
│       → Source references with excerpts                         │
└─────────────────────────────────────────────────────────────────┘
```
