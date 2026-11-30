-- V505: Expand Track 1 (Master in Full Stack Java Development) with Topics, Subtopics, Video Lectures, Detailed Study Notes, Practice Sets (MOCK_TEST), and Real-Time Capstone Brief

UPDATE module
SET order_index = 9
WHERE id = 'b0000000-0000-0000-0000-000000000006'
  AND course_id = 'a0000000-0000-0000-0000-000000000001';

INSERT INTO module (id, course_id, title, order_index, content_url, text_content, topic_group, subtopics_json, quiz_data, estimated_minutes, type)
VALUES
(
    'b0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000001',
    'Core Java 21, OOP, Records & Virtual Threads',
    1,
    'https://www.youtube.com/embed/grEKMHjyxr8',
    $md$# Core Java 21 & Modern Concurrency — Detailed Study Notes

## 1. Modern Java Type System (`record` & `sealed`)
Java 21 eliminates boilerplate DTOs with **Records** and enforces exhaustive domain modeling with **Sealed Interfaces**.

```java
public sealed interface PaymentResult permits PaymentSuccess, PaymentFailed {}
public record PaymentSuccess(String transactionId, long amountPaise) implements PaymentResult {}
public record PaymentFailed(String reasonCode, String message) implements PaymentResult {}
```

### Key Properties of `record`
- Immutable shallowly by default (`private final` fields + canonical constructor + `equals`/`hashCode`/`toString`).
- Supports compact constructor validation before fields are assigned.
- Ideal for API request/response DTOs and read projections.

## 2. Functional Streams & Collector Patterns
- Use `stream().filter().map()` for pure transformations; avoid mutating shared collections inside `forEach`.
- Use `Collectors.groupingBy` + `Collectors.summingLong` for ledger summaries instead of manual nested loops.
- Prefer `Optional` as method return types, **never** as entity fields or method parameters.

## 3. Project Loom: Virtual Threads in Java 21
- Platform threads map 1:1 to OS kernel threads (~1 MB stack each).
- Virtual threads (`Executors.newVirtualThreadPerTaskExecutor()`) are lightweight JVM-managed continuations (~few KB) that unmount cleanly on blocking I/O (JDBC, HTTP clients).
- **Spring Boot 3 Integration:** set `spring.threads.virtual.enabled=true` cleanly handles high-concurrency blocking REST workloads.

### Common Pitfalls to Avoid
- Pinning virtual threads inside long-running `synchronized` I/O blocks — prefer `ReentrantLock` around blocking network calls.
- Catching generic `Exception` without preserving stack trace context.$md$,
    'Topic 1: Core Java 21 Foundations',
    $json$[
      {"title":"Java 21 Records, Sealed Types & Pattern Matching","summary":"Model immutable DTOs and exhaustive switch expressions without boilerplate.","videoUrl":"https://www.youtube.com/embed/grEKMHjyxr8","duration":"28m","keyTakeaways":["Use compact constructors for invariants","Use sealed interfaces with switch exhaustiveness"]},
      {"title":"Streams API, Optionals & Collectors Deep Dive","summary":"Functional data pipelines, groupingBy, flatMap, and null-safe Optional chains.","videoUrl":"https://www.youtube.com/embed/t1-YZ6bF-g0","duration":"24m","keyTakeaways":["Avoid side effects inside stream lambdas","Use map/orElseThrow cleanly"]},
      {"title":"Virtual Threads (Project Loom) & Concurrency","summary":"Scale high-throughput I/O services safely with virtual threads and ReentrantLock.","videoUrl":"https://www.youtube.com/embed/5E0LU85EnTI","duration":"22m","keyTakeaways":["Virtual threads unmount on blocking I/O","Prefer ReentrantLock over synchronized around I/O"]}
    ]$json$::jsonb,
    NULL,
    75,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000002',
    'a0000000-0000-0000-0000-000000000001',
    'Spring Boot 3, REST APIs, Validation & Global Exceptions',
    2,
    'https://www.youtube.com/embed/9SGDpanrc8U',
    $md$# Spring Boot 3 REST Architecture — Detailed Study Notes

## 1. Layered Production Architecture
| Layer | Responsibility | Annotations |
|---|---|---|
| Controller | HTTP mapping, Jakarta `@Valid`, auth principal extraction | `@RestController`, `@RequestMapping` |
| Service | Business rules, transaction boundaries (`@Transactional`), DTO mapping | `@Service`, `@Transactional` |
| Repository | Data persistence via Spring Data JPA / projections | `@Repository`, `JpaRepository` |

## 2. Clean Validation & Global Error Handling
```java
@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> handleValidation(MethodArgumentNotValidException ex) { ... }
}
```
- **Never expose JPA Entities directly** in REST responses (prevents lazy-loading serialization failures & sensitive field leaks like `passwordHash`).
- Use constructor injection (`@RequiredArgsConstructor`) rather than field `@Autowired` injection for clean unit testing with Mockito.

## 3. Idempotency & HTTP Status Semantics
- `GET` (200), `POST` create (201), Validation error (400), Unauthenticated (401), Forbidden (403), Conflict / Duplicate (409).
- Use `Idempotency-Key` headers on ledger transfer endpoints to prevent duplicate debits on network retries.$md$,
    'Topic 2: Spring Boot 3 & Backend Engineering',
    $json$[
      {"title":"IoC Container, Constructor Injection & Bean Scopes","summary":"Understand ApplicationContext lifecycle and clean dependency wiring.","videoUrl":"https://www.youtube.com/embed/9SGDpanrc8U","duration":"26m","keyTakeaways":["Constructor injection enables immutable fields","Avoid circular bean dependencies"]},
      {"title":"DTO Validation & @RestControllerAdvice Error Contracts","summary":"Return predictable JSON errors using Bean Validation and global handlers.","videoUrl":"https://www.youtube.com/embed/Lx2g8kQ0g1g","duration":"22m","keyTakeaways":["Never return raw JPA entities","Use @Valid with custom error responses"]},
      {"title":"Idempotent Ledger APIs & Pagination Best Practices","summary":"Design safe financial mutations and Pageable endpoints.","videoUrl":"https://www.youtube.com/embed/8SGI_XS5OPw","duration":"20m","keyTakeaways":["Enforce bounded Pageable limits","Use idempotency keys on transfers"]}
    ]$json$::jsonb,
    NULL,
    68,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000003',
    'a0000000-0000-0000-0000-000000000001',
    'PostgreSQL Indexing, JPA N+1 Fixes & Flyway Migrations',
    3,
    'https://www.youtube.com/embed/qw--VYLpxG4',
    $md$# PostgreSQL & Spring Data JPA — Detailed Study Notes

## 1. Preventing the N+1 Query Problem
Default `@OneToMany(fetch = FetchType.LAZY)` triggers 1 query for parents + N queries when iterating children.
- Fix with `@EntityGraph` or explicit `JOIN FETCH`:
```java
@Query("SELECT o FROM Order o JOIN FETCH o.items WHERE o.user.id = :userId")
List<Order> findOrdersWithItems(@Param("userId") UUID userId);
```

## 2. Indexing & ACID Transactions
- Always index foreign keys (`user_id`, `course_id`, `account_id`) and frequent filter/sort columns (`created_at DESC`).
- Use `SELECT ... FOR UPDATE` (`@Lock(LockModeType.PESSIMISTIC_WRITE)`) during wallet/bank account balance debits to eliminate race conditions.
- Double-entry bookkeeping: never store only a mutable balance without an immutable `ledger_entries` audit trail.

## 3. Flyway Schema Evolution Rules
- **Never edit an already-applied migration** after deployment; add a new versioned `Vxxx__*.sql` file.
- Guard constraints and columns with `IF NOT EXISTS` / `ON CONFLICT` cleanly.$md$,
    'Topic 3: Database Design & Persistence',
    $json$[
      {"title":"Relational Normalization & Double-Entry Ledger Modeling","summary":"Model immutable financial transactions alongside account balances.","videoUrl":"https://www.youtube.com/embed/qw--VYLpxG4","duration":"25m","keyTakeaways":["Keep immutable ledger rows","Validate non-negative balances atomically"]},
      {"title":"JPA Fetch Strategies & Solving N+1 Queries","summary":"Use JOIN FETCH, @EntityGraph, and DTO projections cleanly.","videoUrl":"https://www.youtube.com/embed/8p0u-j8fX8A","duration":"24m","keyTakeaways":["Avoid Open-Session-In-View anti-pattern","Use readOnly=true transactions for queries"]},
      {"title":"B-Tree Indexing, EXPLAIN ANALYZE & Flyway","summary":"Read query execution plans and ship safe additive migrations.","videoUrl":"https://www.youtube.com/embed/HubezEEEQrU","duration":"21m","keyTakeaways":["Index composite filter+sort pairs","Always ship forward Flyway scripts"]}
    ]$json$::jsonb,
    NULL,
    70,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000101',
    'a0000000-0000-0000-0000-000000000001',
    'Practice Set 1: Core Java 21, Spring Boot & JPA Mastery',
    4,
    NULL,
    $md$# Mid-Track Practice Set: Java 21, Spring Boot & PostgreSQL

Complete this 8-question scenario check (`>= 60%` required) to test your mastery of Virtual Threads, JPA N+1 prevention, ACID locking, and REST architecture before moving into Microservices & Frontend integration.$md$,
    'Practice Assessment 1',
    $json$[{"title":"Scenario Quiz: Concurrency, REST & Persistence","summary":"8 production debugging and architecture MCQs with explanations.","videoUrl":"","duration":"15m","keyTakeaways":["Pass mark: 60%","Instant explanation per question"]}] $json$::jsonb,
    $json$
    {
      "title": "Practice Set 1: Java 21, Spring Boot 3 & PostgreSQL",
      "passingScore": 60,
      "questions": [
        {"id":"j1","question":"Which locking strategy prevents concurrent wallet over-withdrawal when two transfer requests hit the same account simultaneously?","options":["Optimistic or Pessimistic row-level database lock inside @Transactional","Using an in-memory HashMap cache","Marking the Controller method synchronized","Setting FetchType.EAGER on the user relationship"],"correctIndex":0,"explanation":"In clustered or multi-threaded backend services, database-level PESSIMISTIC_WRITE (SELECT ... FOR UPDATE) or optimistic @Version locking ensures atomic balance updates."},
        {"id":"j2","question":"What causes the N+1 query problem in Spring Data JPA?","options":["Using Flyway alongside Hibernate","Fetching N parent rows cleanly, then executing 1 additional lazy SQL query per parent while accessing child collections","Returning ResponseEntity instead of DTOs","Enabling Virtual Threads in Java 21"],"correctIndex":1,"explanation":"Iterating over lazy relationships triggers one SELECT per parent row unless resolved via JOIN FETCH or @EntityGraph."},
        {"id":"j3","question":"Why should Java 21 Virtual Threads avoid long blocking I/O inside synchronized blocks?","options":["Virtual threads cannot catch IOExceptions","Synchronized blocks pin the carrier OS thread until exiting the monitor","Records do not work inside synchronized blocks","Virtual threads disable garbage collection"],"correctIndex":1,"explanation":"In Java 21, entering a synchronized block pins the virtual thread to its OS carrier thread during blocking I/O; ReentrantLock avoids pinning."},
        {"id":"j4","question":"Why are JPA @Entity classes discouraged as direct Spring @RestController request/response payloads?","options":["Jackson cannot serialize UUIDs","Mass-assignment vulnerabilities, bidirectional JSON cycles, and accidental sensitive-field exposure","Entities do not support POST requests","Hibernate blocks JSON serialization on port 8080"],"correctIndex":1,"explanation":"Dedicated DTOs/Records prevent clients from overwriting restricted columns like role or balance and avoid lazy-loading serialization failures."},
        {"id":"j5","question":"Which HTTP status code is most appropriate when a user submits an already-processed duplicate request or conflicting unique resource?","options":["200 OK","404 Not Found","409 Conflict","502 Bad Gateway"],"correctIndex":2,"explanation":"409 Conflict communicates state conflicts cleanly (e.g., duplicate enrollment or already processed submission)."},
        {"id":"j6","question":"What guarantees immutability of audit history in a banking application?","options":["Overwriting user.balance on every transaction without history","Append-only double-entry ledger rows with credit/debit records inside the same ACID transaction","Storing balances only in Redis","Deleting old orders nightly"],"correctIndex":1,"explanation":"Double-entry append-only ledger records inside the same transaction guarantee every rupee is traceable and auditable."},
        {"id":"j7","question":"What is the purpose of @Transactional(readOnly = true) on query service methods?","options":["It allows SQL INSERT statements to run faster","It skips dirty checking overhead in Hibernate and signals read-intent to DB drivers","It disables Spring Security JWT checks","It caches all results in localStorage"],"correctIndex":1,"explanation":"readOnly = true avoids dirty-checking snapshots in the Persistence Context and optimizes DB connection routing."},
        {"id":"j8","question":"Which Java 21 construct ensures the compiler verifies every permitted subtype in a switch statement?","options":["sealed interface with permits clause","final class with private constructor","abstract ArrayList","volatile keyword"],"correctIndex":0,"explanation":"Sealed types restrict subclasses explicitly so switch pattern matching catches missing cases at compile time."}
      ]
    }$json$::jsonb,
    20,
    'MOCK_TEST'
),
(
    'b0000000-0000-0000-0000-000000000004',
    'a0000000-0000-0000-0000-000000000001',
    'Microservices Architecture, Resilience4j & Docker Compose',
    5,
    'https://www.youtube.com/embed/mSnpq-64HnQ',
    $md$# Microservices, Resilience & Containerization — Detailed Study Notes

## 1. Inter-Service Resilience (`Resilience4j`)
When calling downstream payment or notification services:
- **Timeouts first**: Never allow unbounded HTTP client timeouts.
- **Circuit Breaker**: Open the circuit after failure threshold (`failureRateThreshold=50%`) to fail fast rather than exhausting thread pools.
- **Retry with Exponential Backoff**: Only retry **idempotent** operations (`GET`, `PUT`, keyed `POST`).

## 2. Production Multi-Stage Dockerfile for Spring Boot
```dockerfile
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline
COPY src ./src
RUN mvn clean package -DskipTests

FROM eclipse-temurin:21-jre-alpine
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8081
ENTRYPOINT ["java","-XX:+UseContainerSupport","-jar","/app.jar"]
```
- Separates build tools from minimal runtime image (~190 MB vs ~800 MB).$md$,
    'Topic 4: Microservices & Dockerization',
    $json$[
      {"title":"Service Boundaries, API Gateway & Config Externalization","summary":"Split bounded contexts cleanly without creating distributed monoliths.","videoUrl":"https://www.youtube.com/embed/mSnpq-64HnQ","duration":"28m","keyTakeaways":["Database-per-service ownership","Use environment variables via 12-factor config"]},
      {"title":"Circuit Breakers, Retries & Bulkheads with Resilience4j","summary":"Prevent cascading outages across microservice calls.","videoUrl":"https://www.youtube.com/embed/9fcW1v3Y6hA","duration":"22m","keyTakeaways":["Only retry idempotent requests","Configure fallback degradation gracefully"]},
      {"title":"Multi-Stage Dockerfiles & Docker Compose Stacks","summary":"Run Spring Boot + PostgreSQL + Redis reliably in containers.","videoUrl":"https://www.youtube.com/embed/fqMOX6JJhGo","duration":"24m","keyTakeaways":["Use non-root runtime containers","Add container healthchecks for DB readiness"]}
    ]$json$::jsonb,
    NULL,
    74,
    'VIDEO'
),
(
    'b0000000-0000-0000-0000-000000000005',
    'a0000000-0000-0000-0000-000000000001',
    'React 18, TypeScript, Axios Interceptors & Spring Security JWT',
    6,
    'https://www.youtube.com/embed/bMknfKXIFA8',
    $md$# Full Stack Security: React 18 + Spring Security 6 JWT — Detailed Study Notes

## 1. Stateless Security Filter Chain
- Authenticate `OncePerRequestFilter` parsing `Authorization: Bearer <token>`.
- Enforce Role-Based Access Control (`@PreAuthorize("hasRole('ADMIN')")` + route guards).
- Never trust client-supplied `userId` — always read `userPrincipal.getId()` from SecurityContext!

## 2. Frontend React + Axios Auth Flow
```ts
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401) {
      // Refresh token or clean redirect to /login
    }
    return Promise.reject(err);
  }
);
```
- Combine `@tanstack/react-query` caching with optimistic UI or targeted `invalidateQueries`.
- Always sanitize error payloads using a central error extractor helper before rendering toasts.$md$,
    'Topic 5: React 18 & Full-Stack Security',
    $json$[
      {"title":"Spring Security 6 Filter Chain, BCrypt & JWT Claims","summary":"Implement stateless JWT verification and @PreAuthorize guards.","videoUrl":"https://www.youtube.com/embed/KxqlJblhzfI","duration":"27m","keyTakeaways":["Extract user identity from SecurityContext","Hash passwords using BCrypt"]},
      {"title":"React 18 Architecture, Hooks & TanStack Query","summary":"Build fast, predictable SPAs with strict TypeScript contracts.","videoUrl":"https://www.youtube.com/embed/bMknfKXIFA8","duration":"30m","keyTakeaways":["Keep server state in React Query","Handle loading/error states explicitly"]},
      {"title":"Axios Interceptors, CORS & Production Deployment (Vercel/Render)","summary":"Deploy React frontend on Vercel and Java API cleanly with CORS whitelist.","videoUrl":"https://www.youtube.com/embed/7t2alSnE2-I","duration":"20m","keyTakeaways":["Configure exact allowed origins in CORS","Never commit .env secrets to Git"]}
    ]$json$::jsonb,
    NULL,
    77,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000102',
    'a0000000-0000-0000-0000-000000000001',
    'Practice Set 2: Microservices, Spring Security JWT & Deployment Readiness',
    7,
    NULL,
    $md$# Pre-Capstone Assessment: Security, Docker & Full-Stack Integration

Pass this final practice set (`>= 60%`) to unlock your **Real-Time Banking & E-Commerce Microservice Capstone Assignment**. Once unlocked, build and deploy your project to GitHub + Vercel/Live URL to earn your dual certificates.$md$,
    'Practice Assessment 2',
    $json$[{"title":"Production Security & Deployment Readiness Quiz","summary":"8 full-stack security, Docker, and Vercel deployment checks.","videoUrl":"","duration":"15m","keyTakeaways":["Unlocks Real-Time Capstone Allotment","Covers JWT, CORS, Docker multi-stage, Circuit Breakers"]}] $json$::jsonb,
    $json$
    {
      "title": "Practice Set 2: Security, Microservices & Deployment",
      "passingScore": 60,
      "questions": [
        {"id":"j9","question":"Why should a backend controller NEVER trust a userId sent inside the JSON request body for protected actions?","options":["JSON cannot parse UUIDs","An authenticated attacker can spoof another user's ID (IDOR vulnerability); always read identity from SecurityContext/JWT","Spring Boot rejects request bodies with userId fields","PostgreSQL forbids UUID parameters"],"correctIndex":1,"explanation":"Insecure Direct Object Reference (IDOR) lets attackers mutate other accounts unless ownership is verified from the server-verified JWT Principal."},
        {"id":"j10","question":"What is the main advantage of a Docker multi-stage build for Spring Boot applications?","options":["It automatically provisions an AWS RDS cluster","It leaves Maven/JDK build artifacts in the builder stage so the final JRE image is small and minimal","It bypasses Flyway migrations","It disables JVM heap limits"],"correctIndex":1,"explanation":"Copying only the compiled JAR into a minimal JRE runtime stage cuts image size drastically and shrinks attack surface."},
        {"id":"j11","question":"When configuring CORS for a React frontend deployed on Vercel talking to a Spring Boot API, what is best practice?","options":["Set Access-Control-Allow-Origin: * with allowCredentials(true)","Explicitly list trusted frontend origins (e.g. https://your-app.vercel.app and localhost dev origin)","Disable HTTPS completely","Turn off Spring Security completely"],"correctIndex":1,"explanation":"Browsers reject wildcard * combined with credentials; explicitly whitelisting trusted domains enforces origin security."},
        {"id":"j12","question":"What does a Resilience4j Circuit Breaker do when a downstream service begins failing 70% of requests?","options":["Deletes the database","Transitions to OPEN state and short-circuits calls immediately with fallback instead of hanging threads","Restarts the Kubernetes cluster","Retries infinitely without delay"],"correctIndex":1,"explanation":"Failing fast protects upstream thread pools and gives downstream services time to recover."},
        {"id":"j13","question":"Where should production database credentials and JWT signing secrets live?","options":["Hardcoded inside application.yml committed to GitHub","Inside frontend Vite .env files","Injected at runtime via environment variables / secret manager outside version control","Inside React component state"],"correctIndex":2,"explanation":"Secrets must never be committed to source control or bundled into client-side JavaScript."},
        {"id":"j14","question":"Which Axios pattern prevents infinite refresh loops when a `/auth/refresh` endpoint itself returns 401?","options":["Using setInterval every 100ms","Tracking a `_retry` flag per request and skipping refresh interceptor on auth endpoints","Reloading the page inside every component","Removing Authorization headers from all endpoints"],"correctIndex":1,"explanation":"Marking retried requests and bypassing auth routes avoids recursive 401 loops."},
        {"id":"j15","question":"Why must a `VITE_API_URL` environment variable be configured on Vercel before deploying a Vite React app?","options":["Vercel blocks CSS otherwise","Vite bakes `VITE_*` variables at build time so production requests hit your live backend API instead of localhost","Java 21 requires it on startup","Tailwind CSS depends on it"],"correctIndex":1,"explanation":"Client builds run on users' browsers, so `localhost:8081` would fail unless pointed at the deployed backend URL."},
        {"id":"j16","question":"When a Capstone Project is submitted with both GitHub + Live Demo URLs, when are Dual Certificates issued?","options":["Immediately on submission without verification","Only after Admin verifies both URLs and approves the submission as COMPLETED","Before enrolling in the course","After viewing Module 1"],"correctIndex":1,"explanation":"Admin verification ensures real working code and deployment before awarding official Course + Virtual Internship credentials."}
      ]
    }$json$::jsonb,
    20,
    'MOCK_TEST'
),
(
    'b0000000-0000-0000-0000-000000000103',
    'a0000000-0000-0000-0000-000000000001',
    'System Design Blueprint & Capstone Launchpad',
    8,
    'https://www.youtube.com/embed/i53Gi_K3o7I',
    $md$# System Design Blueprint for Your Real-Time Banking Capstone

Before jumping into code, lock down your architecture:
1. **ER Diagram**: `users` -> `accounts` -> `ledger_entries` (debit/credit pair per `transfer_id`) + `idempotency_keys`.
2. **Concurrency Guard**: `SELECT * FROM accounts WHERE id IN (?, ?) ORDER BY id FOR UPDATE` (deterministic lock ordering eliminates deadlocks!).
3. **API Documentation**: Swagger/OpenAPI + clean `README.md` with setup steps, architecture diagram, and API examples.
4. **Deployment Checklist**: Deploy frontend on **Vercel** (`https://...vercel.app`), backend + PostgreSQL on Render/Railway/Fly.io, verify live demo works cleanly without CORS errors!

Mark this briefing complete to **unlock your Real-Time Capstone Project Assignment**. $md$,
    'Topic 6: Architecture & Capstone Prep',
    $json$[
      {"title":"Deadlock-Free Wallet Locking & Idempotency Design","summary":"Order row locks deterministically and design double-entry transaction tables.","videoUrl":"https://www.youtube.com/embed/i53Gi_K3o7I","duration":"20m","keyTakeaways":["Lock accounts in deterministic UUID order","Enforce unique idempotency keys"]},
      {"title":"Writing Production README & Deploying Frontend to Vercel","summary":"Prepare repo documentation, Swagger docs, and live deployment verification.","videoUrl":"https://www.youtube.com/embed/7t2alSnE2-I","duration":"15m","keyTakeaways":["Verify public GitHub repo visibility","Test live Vercel link in Incognito before submitting"]}
    ]$json$::jsonb,
    NULL,
    35,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000006',
    'a0000000-0000-0000-0000-000000000001',
    'Real-Time Capstone Project: Banking & E-Commerce Microservice Engine',
    9,
    'https://github.com/devlens-ai/spring-boot-banking-engine-starter',
    $md$# Real-Time Capstone Project Assigned: Enterprise Banking & E-Commerce API Engine

Congratulations on finishing all Java Full Stack modules and practice assessments! You are now allotted your **real-time production capstone project**.

## Assigned Task Brief
Build and deploy a **Full Stack Banking & Order Ledger Platform** using Java 21, Spring Boot 3, PostgreSQL, and React 18 (deployed live on Vercel).

### Mandatory Deliverables Checklist
1. **Auth & Security:** JWT registration/login with BCrypt hashing and role-based endpoints.
2. **Double-Entry Ledger & Transfers:** Atomic `POST /api/transfers` endpoint using pessimistic/optimistic locking, `Idempotency-Key` header support, and immutable debit/credit history.
3. **Pagination & Filtering:** Server-side paginated transaction history with date/type filters.
4. **Docker & Migrations:** Clean Flyway SQL migrations + `Dockerfile` / `docker-compose.yml` + complete `README.md`.
5. **Live Frontend (Vercel) + Public GitHub Repo:** Deploy the React UI cleanly to Vercel and push full source code to a public GitHub repository.

### Admin Verification & Dual Credentials Rule
- Both **GitHub Repository URL** AND **Live Deployment (Vercel) URL** are **mandatory** to submit.
- Once our Admin team inspects and approves both links, you earn **+100 XP** and automatically unlock:
  1. **Course Completion Certificate**
  2. **Virtual Internship Experience Certificate** (with QR Employer Verification)$md$,
    'Real-Time Capstone Allotment',
    $json$[{"title":"Milestone A: Spring Boot API + Flyway + Ledger Locking","summary":"Implement double-entry ledger, JWT auth, and JUnit tests.","videoUrl":"","duration":"120m","keyTakeaways":["Include JUnit tests for concurrent transfers","Add Flyway schema scripts"]},{"title":"Milestone B: React UI + Live Vercel Deployment & GitHub Submission","summary":"Connect frontend to deployed API, verify live URL, and submit for Admin review.","videoUrl":"","duration":"90m","keyTakeaways":["Both GitHub Repo and Live Vercel URL required","Ensure repo is Public with README.md"]}] $json$::jsonb,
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
