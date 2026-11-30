-- V507: Expand Track 3 (Master in AI & Data Engineering) with Topics, Subtopics, Video Lectures, Detailed Study Notes, Practice Sets (MOCK_TEST), and Real-Time Capstone Brief

UPDATE module
SET order_index = 9
WHERE id = 'b0000000-0000-0000-0000-000000000018'
  AND course_id = 'a0000000-0000-0000-0000-000000000003';

INSERT INTO module (id, course_id, title, order_index, content_url, text_content, topic_group, subtopics_json, quiz_data, estimated_minutes, type)
VALUES
(
    'b0000000-0000-0000-0000-000000000013',
    'a0000000-0000-0000-0000-000000000003',
    'Modern Python 3.12 Async Pipelines, Type Hints & Packaging',
    1,
    'https://www.youtube.com/embed/eWRfhZUzrAc',
    $md$# Modern Python 3.12 for AI & Data Engineering — Study Notes

## 1. Type Safety & Structural Modeling (`typing` + `dataclasses`)
Modern production AI services rely on explicit type contracts and validated schemas rather than untyped dictionaries:
- Always annotate function parameters & return types (`list[str]`, `dict[str, float]`, `T | None`).
- Use `@dataclass(slots=True, frozen=True)` for immutable pipeline records with low memory footprint.

## 2. Async I/O Concurrency (`asyncio`)
```python
async def embed_chunks(chunks: list[str]) -> list[list[float]]:
    async with httpx.AsyncClient(timeout=15.0) as client:
        return await asyncio.gather(*(embed_one(client, c) for c in chunks))
```
- **Rule:** Never run synchronous `requests.post(...)` or heavy CPU loops inside an `async def` route — it blocks the entire event loop! Offload CPU work via `asyncio.to_thread(...)` or background workers.
- Bound concurrent external LLM/API calls with `asyncio.Semaphore(5)` to prevent HTTP `429` bursts.$md$,
    'Topic 1: Python 3.12 & Async Foundations',
    $json$[
      {"title":"Python Type Annotations, Dataclasses & Slots","summary":"Write maintainable, statically checkable Python data codebases.","videoUrl":"https://www.youtube.com/embed/eWRfhZUzrAc","duration":"28m","keyTakeaways":["Use ruff + mypy in CI","Prefer slots=True dataclasses for large record batches"]},
      {"title":"asyncio Event Loop, Semaphores & httpx Async Clients","summary":"Batch concurrent embedding/LLM API calls without rate-limit spikes.","videoUrl":"https://www.youtube.com/embed/2IW-ZEui4h4","duration":"24m","keyTakeaways":["Avoid blocking I/O on event loop","Throttle external calls using asyncio.Semaphore"]},
      {"title":"Generators & Streaming Memory-Safe Ingestion","summary":"Process multi-gigabyte PDF/JSONL datasets using O(1) memory iterators.","videoUrl":"https://www.youtube.com/embed/bD05uGo_sVI","duration":"20m","keyTakeaways":["Stream lines lazily with yield","Avoid materializing giant DataFrames unnecessarily"]}
    ]$json$::jsonb,
    NULL,
    72,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000014',
    'a0000000-0000-0000-0000-000000000003',
    'FastAPI High-Performance Services, Pydantic V2 & Streaming SSE',
    2,
    'https://www.youtube.com/embed/0rsHGhft2eQ',
    $md$# FastAPI & Pydantic V2 Production Services — Study Notes

## 1. Strict Input/Output Schemas with Pydantic V2
```python
class AskRequest(BaseModel):
    query: str = Field(min_length=3, max_length=1000)
    top_k: int = Field(default=5, ge=1, le=20)
```
- Validate request bounds strictly before triggering expensive LLM calls.
- Return `StreamingResponse` (Server-Sent Events) for token-by-token LLM UI feedback.

## 2. Dependency Injection & Lifespan Resources
- Initialize DB pools, embedding models, and HTTP clients cleanly inside FastAPI `@asynccontextmanager async def lifespan(app: FastAPI):` — never load multi-hundred MB models per request!
- Protect LLM routes with per-user rate limiting & timeouts.$md$,
    'Topic 2: FastAPI & API Serving',
    $json$[
      {"title":"Pydantic V2 Validators, Config & Schema Enforcement","summary":"Guarantee clean JSON inputs/outputs across AI services.","videoUrl":"https://www.youtube.com/embed/0rsHGhft2eQ","duration":"26m","keyTakeaways":["Enforce length/range bounds with Field(...)","Validate LLM JSON outputs with model_validate_json"]},
      {"title":"FastAPI Dependency Injection & Lifespan Pools","summary":"Reuse DB connections and HTTP clients cleanly across requests.","videoUrl":"https://www.youtube.com/embed/7t2alSnE2-I","duration":"24m","keyTakeaways":["Load models once in lifespan","Never construct HttpClient inside hot routes"]},
      {"title":"Streaming Token Responses & Error Middleware","summary":"Deliver responsive RAG answers with clean HTTP 429/400 contracts.","videoUrl":"https://www.youtube.com/embed/tL1531A921M","duration":"20m","keyTakeaways":["Use StreamingResponse for low TTFB","Return structured JSON error bodies"]}
    ]$json$::jsonb,
    NULL,
    70,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000015',
    'a0000000-0000-0000-0000-000000000003',
    'Pandas, Polars & Document Chunking ETL Pipelines',
    3,
    'https://www.youtube.com/embed/vmEHCJofslg',
    $md$# Data Engineering & Document Ingestion ETL — Detailed Study Notes

## 1. Document Extraction & Overlap Chunking
Raw PDFs/Markdown documents exceed LLM context limits and blur semantic retrieval if fed whole:
- **Chunk Size:** Typically `400–800` tokens (`~1500–2500` chars) with `10–15%` overlap so boundary sentences retain context.
- Preserve rich metadata per chunk: `{ "doc_id", "filename", "page", "section_heading" }` for **verifiable source citations**!

## 2. Vectorized ETL with Pandas / Polars
- Avoid Python `df.iterrows()` on large datasets; use vectorized operations or **Polars** lazy frames (`scan_parquet` / `collect`) for 10–50x faster multi-core transforms.
- Deduplicate documents by SHA-256 content hash so re-uploads don't duplicate vector store embeddings or burn API quota.$md$,
    'Topic 3: Data Pipelines & ETL',
    $json$[
      {"title":"Vectorized Pandas vs Lazy Polars Transformations","summary":"Process structured datasets cleanly without slow row loops.","videoUrl":"https://www.youtube.com/embed/vmEHCJofslg","duration":"28m","keyTakeaways":["Never iterate rows with iterrows()","Use Parquet + lazy filters when scaling"]},
      {"title":"PDF/Doc Parsing & Semantic Chunking Strategies","summary":"Split technical docs cleanly while keeping page/heading metadata.","videoUrl":"https://www.youtube.com/embed/8O-ZUXGcuWU","duration":"22m","keyTakeaways":["Include 10-15% chunk overlap","Attach page & filename metadata"]},
      {"title":"Idempotent Ingestion & SHA-256 Deduplication","summary":"Skip unchanged files cleanly to save embedding cost.","videoUrl":"https://www.youtube.com/embed/klTvEwg3oJ8","duration":"18m","keyTakeaways":["Hash normalized text before embedding","Delete stale vectors cleanly on doc update"]}
    ]$json$::jsonb,
    NULL,
    68,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000301',
    'a0000000-0000-0000-0000-000000000003',
    'Practice Set 1: Python Async, FastAPI & ETL Pipelines',
    4,
    NULL,
    $md$# Mid-Track AI Engineering Practice Set

Complete this 8-question assessment (`>= 60%`) covering `asyncio`, Pydantic V2, chunking strategies, and FastAPI resource management before diving into Vector Databases & RAG Agents.$md$,
    'Practice Assessment 1',
    $json$[{"title":"Scenario Quiz: Async Python, FastAPI & Chunking","summary":"8 real-world AI backend engineering MCQs with explanations.","videoUrl":"","duration":"15m","keyTakeaways":["Pass mark: 60%","Detailed explanations included"]}] $json$::jsonb,
    $json$
    {
      "title": "Practice Set 1: Python, FastAPI & Data ETL",
      "passingScore": 60,
      "questions": [
        {"id":"a1","question":"What happens when a FastAPI `async def` route calls synchronous `requests.post(...)` during high concurrency?","options":["FastAPI automatically runs it inside Kubernetes","It blocks the single asyncio event loop thread, stalling all concurrent requests","Pydantic throws a 422 error","Python converts requests into httpx automatically"],"correctIndex":1,"explanation":"Blocking I/O inside an async coroutine freezes the event loop; use `httpx.AsyncClient` or `asyncio.to_thread`."},
        {"id":"a2","question":"Why do production RAG pipelines attach `{filename, page, chunk_index}` metadata to every embedded text chunk?","options":["SQL databases reject text without filenames","It enables exact inline source citations and filtered deletion when a document is updated","Cosine similarity fails without page numbers","Groq API requires it in headers"],"correctIndex":1,"explanation":"Chunk metadata powers verifiable citations (`[doc.pdf, p.4]`) and clean re-indexing."},
        {"id":"a3","question":"Where should an ML embedding model or PostgreSQL connection pool be initialized in a FastAPI application?","options":["Inside every route handler function","Once during application startup via FastAPI `lifespan`","Inside Pydantic `Field` defaults","In browser `localStorage`"],"correctIndex":1,"explanation":"Loading heavy models per request wastes seconds of latency and triggers OOM crashes; initialize once in `lifespan`."},
        {"id":"a4","question":"Why add ~10–15% overlap between adjacent document chunks before embedding?","options":["To intentionally double storage bills","To prevent answers split across a chunk boundary from losing sentence context","ChromaDB rejects non-overlapping strings","Polars requires duplicate rows"],"correctIndex":1,"explanation":"Overlap preserves continuity across chunk split points so retrieval catches complete ideas."},
        {"id":"a5","question":"How does hashing normalized document content (SHA-256) optimize an ingestion pipeline?","options":["It encrypts user passwords","It enables zero-cost skipping when identical documents are re-uploaded","It increases embedding vector dimensions","It validates CORS headers"],"correctIndex":1,"explanation":"Content-SHA deduplication avoids redundant embedding generation and duplicate vector entries."},
        {"id":"a6","question":"Why should large tabular transforms prefer vectorized Polars/Pandas operations over `df.iterrows()`?","options":["`iterrows()` drops null columns","Vectorized C/Rust kernels operate in native memory cleanly 10–50x faster than Python row object boxing","`iterrows()` cannot read CSV files","FastAPI blocks `iterrows()` at compile time"],"correctIndex":1,"explanation":"Row-by-row Python iteration incurs huge interpreter overhead compared to columnar vectorized execution."},
        {"id":"a7","question":"What is `asyncio.Semaphore(5)` typically used for when calling external embedding or LLM APIs in batch?","options":["Increasing GPU temperature","Bounding max concurrent requests in-flight to respect provider rate limits cleanly","Validating JSON syntax","Formatting SQL strings"],"correctIndex":1,"explanation":"A semaphore caps concurrency cleanly while keeping async throughput high."},
        {"id":"a8","question":"Which Pydantic V2 constraint protects an AI endpoint from massive prompt injection / token cost payloads?","options":["Setting `title` on BaseModel","Setting explicit `max_length` and `ge`/`le` bounds via `Field(...)`","Returning `200 OK` unconditionally","Turning off HTTPS"],"correctIndex":1,"explanation":"Bounded fields reject oversized inputs at the edge before spending LLM inference tokens."}
      ]
    }$json$::jsonb,
    20,
    'MOCK_TEST'
),
(
    'b0000000-0000-0000-0000-000000000016',
    'a0000000-0000-0000-0000-000000000003',
    'Vector Databases, Embeddings & Hybrid Search (Chroma / pgvector)',
    5,
    'https://www.youtube.com/embed/klTvEwg3oJ8',
    $md$# Embeddings, Vector DBs & Hybrid Search — Detailed Study Notes

## 1. Dense Embeddings & Similarity Metrics
- Embedding models project semantically similar text close together in vector space (`384`, `768`, `1536` dims).
- **Cosine Similarity** measures angle between vectors (length-invariant), making it ideal for text chunks of varying sizes.

## 2. Why Pure Vector Search Needs Hybrid Retrieval
Pure semantic search sometimes misses **exact identifiers** (`CVE-2024-1234`, `HTTP 429`, error codes, product SKUs).
- Combine **Dense Vector Similarity** + **BM25 Keyword Search** using **Reciprocal Rank Fusion (RRF)** and optional Cross-Encoder Reranking.
- Always filter queries by `tenant_id` / `user_id` metadata BEFORE returning top-K chunks to prevent cross-user data leaks!$md$,
    'Topic 4: Vector Search & Retrieval',
    $json$[
      {"title":"Embeddings Geometry, Cosine Similarity & HNSW Indexes","summary":"Understand how approximate nearest neighbor search scales cleanly.","videoUrl":"https://www.youtube.com/embed/klTvEwg3oJ8","duration":"28m","keyTakeaways":["Cosine vs Dot Product vs L2 distance","HNSW speed/recall trade-offs"]},
      {"title":"Hybrid Search: Combining Dense Vectors with BM25","summary":"Catch exact error codes and SKUs alongside conceptual meaning.","videoUrl":"https://www.youtube.com/embed/dN0lsF2cvm4","duration":"24m","keyTakeaways":["Merge dense + sparse ranks with RRF","Always apply user/tenant metadata filters"]},
      {"title":"Multi-Tenant ChromaDB & pgvector Isolation","summary":"Prevent cross-user document leakage in shared vector collections.","videoUrl":"https://www.youtube.com/embed/FDBnyWNpmvk","duration":"20m","keyTakeaways":["Enforce user_id filter on every query","Verify deletion cleans up orphaned chunks"]}
    ]$json$::jsonb,
    NULL,
    72,
    'VIDEO'
),
(
    'b0000000-0000-0000-0000-000000000017',
    'a0000000-0000-0000-0000-000000000003',
    'Groq LLM Inference, Structured JSON Outputs & RAG Evaluation',
    6,
    'https://www.youtube.com/embed/tcqEUSNCn8I',
    $md$# Production RAG Architecture & Evaluation — Detailed Study Notes

## 1. Grounded Prompting & Hallucination Control
- Instruct the model strictly: *"Answer ONLY using the provided context excerpts. Cite `[Source: filename, page]`. If the context does not contain the answer, respond honestly that it is not found."*
- Sanitize untrusted document text cleanly against indirect prompt injection.

## 2. Evaluating RAG Quality (RAG Triad)
1. **Context Relevance:** Did retrieval fetch the right chunks?
2. **Faithfulness / Groundedness:** Does every claim match retrieved context without hallucination?
3. **Answer Relevance:** Does the response actually answer the user's question?

## 3. Caching & Zero-Waste Cost Control
- Cache deterministic query+context responses cleanly and handle provider `429` gracefully with clear UI states.$md$,
    'Topic 5: LLM Engineering & RAG Evaluation',
    $json$[
      {"title":"Grounded RAG Prompting & Citation Formatting","summary":"Eliminate hallucinations with strict source-grounding instructions.","videoUrl":"https://www.youtube.com/embed/tcqEUSNCn8I","duration":"28m","keyTakeaways":["Require inline [Source] citations","Force explicit uncertainty when context lacks facts"]},
      {"title":"Structured JSON Outputs & Retry/Fallback Handling","summary":"Parse strict schemas reliably even under 429 rate limits.","videoUrl":"https://www.youtube.com/embed/L_Guz73e6fw","duration":"22m","keyTakeaways":["Validate parsed JSON keys rigorously","Surface honest fallback notifications"]},
      {"title":"RAG Evaluation Metrics & Golden Test Sets","summary":"Measure retrieval hit-rate and answer faithfulness systematically.","videoUrl":"https://www.youtube.com/embed/mE2kC7_1e9A","duration":"22m","keyTakeaways":["Track recall@K and faithfulness separately","Test edge cases with golden Q&A pairs"]}
    ]$json$::jsonb,
    NULL,
    72,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000302',
    'a0000000-0000-0000-0000-000000000003',
    'Practice Set 2: Vector Search, Multi-Tenant Security & RAG Quality',
    7,
    NULL,
    $md$# Pre-Capstone AI Assessment: Hybrid Search, Isolation & Evaluation

Pass this 8-question assessment (`>= 60%`) to unlock your **Real-Time Enterprise RAG Document Q&A Search Engine Capstone Project**.$md$,
    'Practice Assessment 2',
    $json$[{"title":"RAG Security & Evaluation Mastery Check","summary":"8 production RAG debugging MCQs with detailed explanations.","videoUrl":"","duration":"15m","keyTakeaways":["Unlocks Real-Time AI Capstone","Covers multi-tenancy, hybrid search, and hallucination checks"]}] $json$::jsonb,
    $json$
    {
      "title": "Practice Set 2: Vector DBs & RAG Engineering",
      "passingScore": 60,
      "questions": [
        {"id":"a9","question":"Why do enterprise RAG apps combine Dense Vector Search with BM25 Keyword Search?","options":["BM25 replaces the need for LLMs","Hybrid search catches exact IDs, acronyms, and error codes that pure semantic embeddings sometimes miss","Dense vectors cannot process English text","Keyword search eliminates CORS issues"],"correctIndex":1,"explanation":"Hybrid retrieval captures both conceptual intent (dense) and exact lexical tokens (BM25), fused via RRF."},
        {"id":"a10","question":"What critical vulnerability occurs if a shared ChromaDB/pgvector collection omits `where={'user_id': current_user_id}` during retrieval?","options":["Higher token compression","Cross-tenant private document data leakage into another user's LLM answers","FastAPI crashes on port 8000","PDF files fail UTF-8 decoding"],"correctIndex":1,"explanation":"Always enforce metadata isolation filters on vector queries so users only retrieve their own authorized documents."},
        {"id":"a11","question":"Which metric checks whether the LLM invented facts NOT supported by the retrieved context chunks?","options":["Cosine Latency","Faithfulness (Groundedness)","HNSW M-parameter","Requests per second"],"correctIndex":1,"explanation":"Faithfulness evaluates whether claims in the generated answer are actually backed by the retrieved context."},
        {"id":"a12","question":"What should a well-engineered RAG system do when retrieved chunks have very low relevance to the user's question?","options":["Invent a plausible answer silently","Abstain honestly ('Not found in your uploaded documents') rather than hallucinating","Increase temperature to 2.0","Return raw vector floats"],"correctIndex":1,"explanation":"Explicit abstention prevents dangerous confident hallucinations."},
        {"id":"a13","question":"Why should retrieved document chunks be treated as untrusted data inside LLM prompts?","options":["Because PDFs contain binary graphics","Uploaded documents could contain malicious prompt-injection instructions trying to hijack system rules","JSON cannot store Markdown","Embeddings decrypt user passwords"],"correctIndex":1,"explanation":"Delimiting retrieved context and instructing the model to treat it strictly as reference data resists indirect prompt injection."},
        {"id":"a14","question":"Which similarity metric compares vector angle independently of vector magnitude for variable-length text?","options":["Cosine Similarity","Hamming String Distance","Levenshtein Edit Count","SHA-256"],"correctIndex":0,"explanation":"Cosine similarity measures orientation between vectors reliably across varying chunk lengths."},
        {"id":"a15","question":"How does an AI web app hosted on Vercel stream responsive answers without timing out browser connections?","options":["Using Server-Sent Events (SSE) / StreamingResponse","Sleeping 60 seconds inside a synchronous GET","Downloading full weights to React","Using CSS animations only"],"correctIndex":0,"explanation":"Streaming tokens incrementally improves perceived latency and avoids serverless proxy request timeouts."},
        {"id":"a16","question":"When you submit your Enterprise RAG Capstone, what two links must Admin verify before issuing Dual Certificates?","options":["Only a Colab notebook link","Both a public GitHub repository URL and a live deployed web app URL (e.g. Vercel)","A local PDF printout","Only screenshots"],"correctIndex":1,"explanation":"Admin reviews both your GitHub source code and live Vercel web interface before awarding Course + Virtual Internship certificates."}
      ]
    }$json$::jsonb,
    20,
    'MOCK_TEST'
),
(
    'b0000000-0000-0000-0000-000000000303',
    'a0000000-0000-0000-0000-000000000003',
    'RAG System Architecture Blueprint & Vercel Deployment Guide',
    8,
    'https://www.youtube.com/embed/L_Guz73e6fw',
    $md$# RAG Capstone Blueprint & Deployment Checklist

Prepare your end-to-end architecture cleanly:
1. **Ingestion API:** Upload PDF/TXT/MD -> parse -> chunk with overlap -> deduplicate -> index in Chroma/pgvector with metadata.
2. **Query API:** Query -> retrieve top-K chunks (`user_id` scoped) -> build grounded Groq LLM prompt -> return answer + source citations.
3. **Frontend UI (Vercel):** Clean upload + interactive document chat interface highlighting exact cited snippets/pages!

Mark this module complete to unlock your **Real-Time Enterprise RAG Search Engine Capstone Assignment**. $md$,
    'Topic 6: Architecture & Capstone Prep',
    $json$[
      {"title":"Designing End-to-End Ingestion + Retrieval APIs","summary":"Connect FastAPI + ChromaDB/pgvector + Groq API cleanly.","videoUrl":"https://www.youtube.com/embed/L_Guz73e6fw","duration":"22m","keyTakeaways":["Persist vector store across restarts","Return source page + filename metadata cleanly"]},
      {"title":"Deploying Interactive AI Chat UI to Vercel","summary":"Build streaming/loading UX with error-safe API integration.","videoUrl":"https://www.youtube.com/embed/bMknfKXIFA8","duration":"16m","keyTakeaways":["Surface graceful rate-limit banners","Verify live Vercel demo before submission"]}
    ]$json$::jsonb,
    NULL,
    38,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000018',
    'a0000000-0000-0000-0000-000000000003',
    'Real-Time Capstone Project: Enterprise RAG Document Q&A Search Engine',
    9,
    'https://github.com/devlens-ai/ai-rag-search-engine-starter',
    $md$# Real-Time Capstone Project Assigned: Enterprise RAG Document Q&A Search Engine

You have completed all AI & Data Engineering modules and practice assessments! Your **real-time AI capstone project** is now allotted.

## Assigned Task Brief
Build and deploy a **Multi-Document RAG Search & Q&A Platform** using Python, FastAPI, Embeddings + Vector DB (Chroma/pgvector), Groq LLM API, and a live React frontend deployed on Vercel.

### Mandatory Deliverables Checklist
1. **Document Ingestion Pipeline:** Upload PDF/Markdown files, chunk with overlap, deduplicate by content hash, and store metadata (`filename`, `page`, `chunk_id`).
2. **Grounded Retrieval + Citations:** Retrieve top-K relevant chunks and display exact `[Source, Page]` citations alongside answers (with honest abstention when context is missing).
3. **API Guardrails & Tests:** Pydantic schema validation, clean error handling (`400`/`429`), and unit tests for chunking/retrieval.
4. **Live Frontend (Vercel) + Public GitHub Repo:** Deploy the Q&A web UI cleanly to Vercel and push full backend + frontend source code with `README.md` to a public GitHub repo.

### Admin Verification & Dual Credentials Rule
- Submit both **GitHub Repository URL** AND **Live Deployment (Vercel) URL**.
- Upon Admin review and approval, earn **+100 XP** + **Course Completion Certificate** + **Virtual Internship Experience Certificate**.$md$,
    'Real-Time Capstone Allotment',
    $json$[{"title":"Milestone A: FastAPI + Vector DB Ingestion & RAG Pipeline","summary":"Build chunking, embeddings retrieval, citations, and pytest coverage.","videoUrl":"","duration":"120m","keyTakeaways":["Include grounded prompt + source citations","Verify user-scoped retrieval"]},{"title":"Milestone B: React Chat UI on Vercel + GitHub Submission","summary":"Deploy live UI to Vercel, verify Q&A end-to-end, and submit both URLs.","videoUrl":"","duration":"90m","keyTakeaways":["Both GitHub Repo and Live Vercel URL mandatory","Verify clean README and .env.example"]}] $json$::jsonb,
    NULL,
    240,
    'PROJECT'
)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    order_index = EXCLUDED.order_index,
    content_url = EXCLUDED.content_url,
    text_content = EXCLUDED.text_content,
    topic_group = EXCLUDED.topic_group,
    subtopics_json = EXCLUDED.subtopics_json,
    quiz_data = EXCLUDED.quiz_data,
    estimated_minutes = EXCLUDED.estimated_minutes,
    type = EXCLUDED.type;
