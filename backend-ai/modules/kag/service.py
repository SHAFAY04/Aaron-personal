import json
import logging
import re
import uuid
from typing import Any, Dict, List

import httpx
from fastapi import HTTPException
from modules.kag.schema import PROPERTY_SCHEMA
from neo4j import GraphDatabase
from openai import OpenAI

from core.config import settings

logger = logging.getLogger(__name__)


class KagService:
    def __init__(self) -> None:

        # This project loads `.env` via `core.config.settings`.
        # Use `settings.*` (not `os.getenv`) so local `.env` works reliably.
        self.openai_client = None
        api_key = settings.OPENAI_API_KEY
        self.model_name = getattr(
            settings, "OPENAI_MODEL", "gpt-4o") or "gpt-4o"

        if api_key:
            try:
                self.openai_client = OpenAI(api_key=api_key)
            except Exception as e:
                logger.error(f"Failed to initialize OpenAI client: {e}")

        # INITIALIZING NEO4J GRAPH DATABASE
        neo4j_uri = settings.NEO4J_URI
        neo4j_username = settings.NEO4J_USERNAME
        neo4j_password = settings.NEO4J_PASSWORD

        if not (neo4j_uri and neo4j_username and neo4j_password):
            raise RuntimeError(
                "Missing Neo4j env vars. Required: NEO4J_URI, NEO4J_USERNAME, NEO4J_PASSWORD"
            )

        self.driver = GraphDatabase.driver(
            neo4j_uri,
            auth=(neo4j_username, neo4j_password),
        )
        try:
            self.driver.verify_connectivity()
            print("Neo4j Connection Successful!")
        except Exception as e:
            print(f"Neo4j   Connection Failed: {e}")

        # INITIALIZING QDRANT VECTOR DATABASE.
        self.qdrant_collection = settings.QDRANT_COLLECTION
        self._qdrant_base = settings.QDRANT_URL.rstrip("/")

    def _require_openai(self) -> OpenAI:
        """
        Ensures the Gemini client is initialized before use.
        """
        if self.openai_client is None:
            raise RuntimeError(
                "OPENAI_API_KEY is not set in environment variables. ")
        return self.openai_client

    def _qdrant_headers(self) -> Dict[str, str]:
        headers: Dict[str, str] = {"Content-Type": "application/json"}
        if settings.QDRANT_API_KEY:
            headers["api-key"] = settings.QDRANT_API_KEY
        return headers

    async def _ensure_qdrant_collection(
        self, http: httpx.AsyncClient, vector_size: int
    ) -> None:
        url = f"{self._qdrant_base}/collections/{self.qdrant_collection}"
        r = await http.get(url, headers=self._qdrant_headers())
        if r.status_code == 200:
            return
        if r.status_code == 404:
            body = {
                "vectors": {
                    "size": vector_size,
                    "distance": "Cosine",
                }
            }
            r2 = await http.put(url, headers=self._qdrant_headers(), json=body)
            if r2.is_success:
                return
            raise HTTPException(
                status_code=502,
                detail=f"Qdrant create collection failed: {r2.status_code} {r2.text}",
            )
        raise HTTPException(
            status_code=502,
            detail=f"Qdrant collection check failed: {r.status_code} {r.text}",
        )

    async def _qdrant_upsert_point(
        self,
        http: httpx.AsyncClient,
        point_id: str,
        vector: List[float],
        payload: Dict[str, Any],
    ) -> None:
        url = f"{self._qdrant_base}/collections/{self.qdrant_collection}/points"
        body = {
            "points": [
                {
                    "id": point_id,
                    "vector": vector,
                    "payload": payload,
                }
            ]
        }
        r = await http.put(
            url,
            headers=self._qdrant_headers(),
            params={"wait": "true"},
            json=body,
        )
        if not r.is_success:
            raise HTTPException(
                status_code=502,
                detail=f"Qdrant upsert failed: {r.status_code} {r.text}",
            )

    @staticmethod
    def _merge_property_entities_from_triples(
        existing: List[Dict[str, Any]],
        triples: List[Dict[str, Any]],
    ) -> List[Dict[str, Any]]:
        """
        Incrementally build the registry passed into the next KAG prompt.

        - Every Property subject `s` becomes an entry `{name, type: Property}`.
        - `reference_number` triples attach `reference_number` to that subject.
        - Entries that share the same `reference_number` but different `name`
          are merged into one row (canonical name + `aliases` for other labels).
        """
        by_name_lower: Dict[str, Dict[str, Any]] = {}
        for e in existing:
            if e.get("type") != "Property":
                continue
            n = (e.get("name") or "").strip()
            if not n:
                continue
            by_name_lower[n.lower()] = dict(e)

        for t in triples or ():
            if not isinstance(t, dict):
                continue
            try:
                s, p, o, st = t["s"], t["p"], t["o"], t["s_type"]
            except KeyError:
                continue
            if st != "Property" or not isinstance(s, str):
                continue
            name = s.strip()
            if not name:
                continue
            key = name.lower()
            if key not in by_name_lower:
                by_name_lower[key] = {"name": name, "type": "Property"}
            row = by_name_lower[key]
            if p == "reference_number" and o is not None:
                ref = str(o).strip()
                if ref:
                    row["reference_number"] = ref

        # Merge rows that share the same reference_number (e.g. "Dc Road Site" vs "Property 01")
        by_ref: Dict[str, List[Dict[str, Any]]] = {}
        for row in by_name_lower.values():
            ref = row.get("reference_number")
            if ref:
                by_ref.setdefault(ref, []).append(row)

        merged_by_ref: Dict[str, Dict[str, Any]] = {}
        for ref, group in by_ref.items():
            if len(group) <= 1:
                merged_by_ref[ref] = group[0]
                continue
            names = [g["name"] for g in group]
            canonical = max(
                names,
                key=lambda n: (
                    0 if re.search(r"property\s*\d+", n, re.I) else 1,
                    len(n),
                ),
            )
            aliases = sorted({n for n in names if n != canonical})
            merged_by_ref[ref] = {
                "name": canonical,
                "type": "Property",
                "reference_number": ref,
                **({"aliases": aliases} if aliases else {}),
            }

        out: List[Dict[str, Any]] = []
        seen_lower: set[str] = set()
        for row in by_name_lower.values():
            ref = row.get("reference_number")
            if ref and ref in merged_by_ref:
                mr = merged_by_ref[ref]
                mk = mr["name"].strip().lower()
                if mk not in seen_lower:
                    out.append(dict(mr))
                    seen_lower.add(mk)
                    for a in mr.get("aliases", []):
                        seen_lower.add(a.strip().lower())
                continue
            nk = row["name"].strip().lower()
            if nk not in seen_lower:
                out.append(dict(row))
                seen_lower.add(nk)

        out.sort(key=lambda r: (r.get("reference_number") or "", r["name"]))
        return out

    async def create_embeddings_and_kag(
        self, chunks: List[Dict], file_id: str, file_name: str
    ):
        """
        Creates Vector Embeddings (RAG) and Knowledge Graph Triples (KAG) simultaneously.
        """

        # initializing the openai client here
        client = self._require_openai()

        print("CREATE EMBEDDINGS AND RAG METHOD GOT CALLED")
        print(f"WE GOT {len(chunks)} CHUNKS TO PROCESS!")
        # Keep whole chunk dict so we can store metadata in Qdrant payload.
        valid_chunks = [c for c in chunks if c.get("content", "").strip()]

        # HERE WE BASICALLY FIRST GENERATE EMBEDDING FOR EACH TEXT CHUNK
        # THEN WE UPLOAD IT TO THE VECTOR DB
        # THEN WE ASK OPENAI TO CREATE SPO TRIPLES OF IT.
        # Registry of Property entities seen so far (name, reference_number, aliases) — fed into each KAG prompt.
        already_extracted_entities: List[Dict[str, Any]] = []

        async with httpx.AsyncClient(timeout=120.0) as http:
            for chunk in valid_chunks:
                i = int(chunk.get("chunk_index", 0))
                text = chunk.get("content", "")

                # 1. GENERATE RAG EMBEDDING
                resp = client.embeddings.create(
                    model="text-embedding-3-small", input=text)
                # openai does this
                # vector = resp.data[0].embedding
                vector = resp.data[0].embedding
                print(
                    f"this generated EMBEDDINGS/VECTOR for chunk {i}'s TEXT, we gotta upload it to vectorDB"
                )
                vector_uuid = str(uuid.uuid4())

                # Upload vector to Qdrant with the same UUID we also store on Neo4j edges.
                await self._ensure_qdrant_collection(http, vector_size=len(vector))
                await self._qdrant_upsert_point(
                    http,
                    vector_uuid,
                    vector,
                    {
                        "file_id": file_id,
                        "file_name": file_name,
                        "chunk_index": i,
                        "page_number": int(chunk.get("page_number", 0) or 0),
                        "content": text,
                    },
                )

                # 2. GENERATE KAG TRIPLES (KAG-Builder Phase)
                print(
                    f"Now we will give chunk {i}'s Text to openAi to find us SPO triplets"
                )
                extraction_prompt = f"""
                    You are a Knowledge Graph extraction expert. Your job is to extract structured triples
                    from a property brochure PDF page. You will output ONLY a JSON array of triples.
                    No explanations, no markdown, no preamble.

                    ### SCHEMA YOU MUST STRICTLY FOLLOW:
                    {json.dumps(PROPERTY_SCHEMA, indent=2)}

                    You MUST only use predicates (p) from this list:
                    For Property entities: located_in, has_amenity, developed_by, near_to, governed_by,
                        has_payment_plan, name, reference_number, area_kanal_marla, area_sq_yards,
                        frontage_feet, earnest_money_amount
                    For Location entities: city, district, address_site_name, latitude, longitude
                    For SaleProcess entities: eligibility, bid_submission_address, bid_deadline,
                        bid_documents_required, earnest_money_refund_policy, right_to_reject
                    For PaymentPlan entities: down_payment_percent, down_payment_deadline_days,
                        installment_1_percent, installment_1_deadline_months, final_payment_percent,
                        final_payment_deadline_months, early_payment_discount_percent,
                        early_payment_deadline_days, transfer_condition

                    Do NOT invent predicates. If a fact doesn't fit any predicate above, skip it.

                    ---

                    ### ALREADY EXTRACTED ENTITIES (do NOT recreate these — reuse their exact names):
                    {json.dumps(already_extracted_entities, indent=2)}

                    ---

                    ### TEXT FROM CURRENT PAGE:
                    "{text}"

                    ---

                    ### CRITICAL THINKING STEPS — follow these in order:

                    **STEP 1 — Identify Page Type.**
                    - **Individual Listing Flyer:** Extract property specs, location, and landmarks.
                    - **Table of Listings:** Extract one entity per row (Name, City, Size).
                    - **Legal/Terms Page:** Extract SaleProcess or PaymentPlan triples.
                    - **Cover/Intro:** Extract only the Developer/Brokerage name (e.g., "Colliers", "Fineberg").

                    **STEP 2 — Resolve the Primary Property Subject.**
                    - Identify the primary site name or address (e.g., "Fuel Xpress" or "909 E Rolling Hills").
                    - Use a **Clean Short Name** as the Subject (e.g., "Rolling Hills Suite B").
                    - **Deduplication:** Check the ALREADY EXTRACTED ENTITIES list. If this property was mentioned on a previous page (even under a reference number like "Property 01"), reuse that exact Name string.
                    - **Reference ID triple (required when visible):** If the page shows a listing index or brochure ref (e.g. "Property 01", "Ref 02", "#03"), emit one triple with `p` exactly `reference_number` and `o` the digits only or short id (e.g. "01", "02"). Use the **same** subject `s` you use for other facts about that listing.

                    **STEP 3 — Extract Property Facts (US Context).**
                    - **Area:** Map SF (Square Feet) to `area_sq_yards` (Calculation: SF / 9) or use the most relevant area predicate. If Acres are mentioned (e.g., "1.14 AC"), include it in `area_kanal_marla` as a string for now.
                    - **Nearby POIs:** Identify "Adjacent to", "Minutes from", or "Steps from" landmarks (e.g., "Whole Foods", "Interstate 49"). Map these as `near_to` relationships from the **Property** to a PointOfInterest.
                    - **Frontage:** Capture road frontage (e.g., "200 ft on Hwy 71").

                    **STEP 4 — Geography & Location.**
                    - **Subject:** Create/reuse a Location entity named after the **City** (e.g., "Fayetteville").
                    - **District:** Use this for the **County** (e.g., "Washington County").
                    - **Address:** `address_site_name` MUST be the full street address including Zip (e.g., "1501 N College Ave, Fayetteville, AR 72703"). This is attached to the **Location** entity.

                    **STEP 5 — Sale & Payment Info.**
                    - Create shared entities like "Standard Purchase Terms" or "Lease Process" if the page describes global rules for the brochure.

                    ---

                    ### FORMATTING & QUALITY RULES:

                    1. **TITLE CASE:** All Subject (s) and Object (o) strings must be Title Case. (e.g., "Scottsdale Center"). Never ALL CAPS.
                    2. **RELATIONSHIP DIRECTION:** `near_to` belongs to the **Property**, not the City. 
                    - CORRECT: s="Fuel Xpress", p="near_to", o="VA Medical Center"
                    3. **NO NULLS:** Never emit a triple where s, p, or o is null or empty.
                    4. **NO NOISE:** Strip phone numbers, email addresses, "CPD/VPD" traffic counts, and "Scan for Location" prompts.
                    5. **COORDINATES:** Latitude/Longitude must be attached to the **Location** entity, not the property building.

                    ### OUTPUT FORMAT:
                    [
                    {{"s": "Clean Property Name", "p": "located_in", "o": "City Name", "s_type": "Property", "o_type": "Location"}},
                    {{"s": "Clean Property Name", "p": "reference_number", "o": "01", "s_type": "Property", "o_type": "Attribute"}},
                    {{"s": "City Name", "p": "address_site_name", "o": "Full Address with Zip", "s_type": "Location", "o_type": "Attribute"}}
                    ]
                    """
                kag_resp = client.chat.completions.create(
                    model=self.model_name,
                    temperature=0,
                    messages=[
                        {"role": "user", "content": extraction_prompt},
                    ],
                )
                print(f"kag_Resp: {kag_resp}")

                try:
                    raw_content = kag_resp.choices[0].message.content or ""
                    triples = json.loads(raw_content)
                    if isinstance(triples, dict):
                        triples = triples.get("triples", [triples])
                    if isinstance(triples, dict):
                        triples = [triples]
                except json.JSONDecodeError:
                    print(f"Skipping chunk {i} due to invalid JSON")
                    triples = []

                already_extracted_entities = self._merge_property_entities_from_triples(
                    already_extracted_entities, triples
                )

                # 3. SAVE TO NEO4J (Mutual Indexing)
                if triples:
                    print(f"triples: {triples}")

                    print(
                        f"Now we will try put chunk {i}'s SPO Triplets into GraphDB")
                    with self.driver.session() as session:
                        for t in triples:

                            # THIS LANGUAGE IS GRAPH LANGUAGE CALLED "CYPHER" VERY DIFFERENT THAN AVG SQL
                            # IT ALSO HAS CREATE BUT THE MERGE STATEMENT IS EFFICIENT CHECKS IF AN ENTITY OR RELATIONSHIP
                            # IS ALREADY EXISTING HELPS WITH DUPLICATES.
                            # BUT EVEN WITH MERGE STATEMENETS THE KEY IN GRAPH DATABASES IS THAT YOU HAVE TO SPLIT EVERY OPERATION IN A SEPERATE LINE
                            # lIKE WE DID HERE SO THAT WE DONT RUN INTO DUPLICATES
                            session.run(
                                """
                                MERGE (s:Entity {name: $s, type: $s_type})
                                MERGE (o:Entity {name: $o, type: $o_type})
                                MERGE (s)-[r:FACT {predicate: $p}]->(o)
                                SET r.source_chunk_id = $vector_uuid
                            """,
                                s=t["s"],
                                p=t["p"],
                                o=t["o"],
                                s_type=t["s_type"],
                                o_type=t["o_type"],
                                vector_uuid=vector_uuid,
                            )

    def kag_solver_query(self, user_query: str):
        """
        Logic Planning Phase: LLM converts question to a Graph Query.
        """
        planner_prompt = f"""
            User Question: {user_query}
            Convert this into a Neo4j Cypher query. 
            Example: "Find property in Downtown under 500k" -> 
            MATCH (p:Entity {{type: 'Property'}})-[:FACT {{predicate: 'located_in'}}]->(l:Entity {{name: 'Downtown'}})
            MATCH (p)-[:FACT {{predicate: 'has_price'}}]->(price:Entity)
            WHERE toFloat(price.name) < 500000
            RETURN p.name, price.name
            """
        plan_resp = self._require_openai().chat.completions.create(
            model=self.model_name,
            messages=[{"role": "user", "content": planner_prompt}],
        )
        cypher = plan_resp.choices[0].message.content
        return cypher
