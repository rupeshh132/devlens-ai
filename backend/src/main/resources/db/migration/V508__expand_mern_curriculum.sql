-- V508: Expand Track 4 (Master in Full Stack MERN Development) with Topics, Subtopics, Video Lectures, Detailed Study Notes, Practice Sets (MOCK_TEST), and Real-Time Capstone Brief

UPDATE module
SET order_index = 9
WHERE id = 'b0000000-0000-0000-0000-000000000024'
  AND course_id = 'a0000000-0000-0000-0000-000000000004';

INSERT INTO module (id, course_id, title, order_index, content_url, text_content, topic_group, subtopics_json, quiz_data, estimated_minutes, type)
VALUES
(
    'b0000000-0000-0000-0000-000000000019',
    'a0000000-0000-0000-0000-000000000004',
    'MongoDB Data Modeling, Compound Indexing & Aggregation Pipelines',
    1,
    'https://www.youtube.com/embed/ofme2o29ngU',
    $md$# MongoDB Architecture & Aggregation — Detailed Study Notes

## 1. Embedding vs Referencing Documents
| Pattern | Use When | Example |
|---|---|---|
| **Embed** | Bounded `1:Few` sub-docs read together cleanly | Comment reactions, checklist items inside small card |
| **Reference (`ObjectId`)** | Unbounded `1:Many` / `Many:Many` growing indefinitely | Workspace messages, audit logs, board activity |

## 2. Compound Indexes (ESR Rule)
Order compound index keys by **Equality -> Sort -> Range**:
```js
db.tasks.createIndex({ workspaceId: 1, updatedAt: -1 });
```
- Always inspect `.explain("executionStats")` to confirm `IXSCAN` instead of full-collection `COLLSCAN`.
- Use `$match` early in aggregation pipelines so MongoDB narrows documents using indexes before `$lookup` or `$group`.$md$,
    'Topic 1: MongoDB Data Modeling',
    $json$[
      {"title":"Schema Design: Embedding vs Referencing & Limits","summary":"Respect the 16MB BSON limit and model growing collections cleanly.","videoUrl":"https://www.youtube.com/embed/ofme2o29ngU","duration":"26m","keyTakeaways":["Avoid unbounded growing embedded arrays","Add schema validation rules cleanly"]},
      {"title":"Compound Indexes & ESR Query Optimization","summary":"Eliminate COLLSCAN latency spikes with ESR-ordered indexes.","videoUrl":"https://www.youtube.com/embed/1S3R2W5iD7g","duration":"22m","keyTakeaways":["Follow Equality -> Sort -> Range key ordering","Verify plans using explain()"]},
      {"title":"Aggregation Pipelines ($match, $group, $lookup, $facet)","summary":"Run analytics and pagination cleanly inside MongoDB.","videoUrl":"https://www.youtube.com/embed/vx1C-X9w3aE","duration":"24m","keyTakeaways":["Filter with $match at stage 1","Project only required UI fields cleanly"]}
    ]$json$::jsonb,
    NULL,
    72,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000020',
    'a0000000-0000-0000-0000-000000000004',
    'Express.js Enterprise Architecture, Zod Validation & Security Hardening',
    2,
    'https://www.youtube.com/embed/7H_QH9nipNs',
    $md$# Express.js Security & Production Architecture — Detailed Study Notes

## 1. Hardening Express Middleware Pipeline
- Apply `helmet()` for security HTTP headers, strict `cors({ origin: ALLOWED_ORIGINS, credentials: true })`, and `express.json({ limit: '100kb' })` to prevent payload DoS.
- Add `express-rate-limit` on `/api/auth/*` endpoints to mitigate credential stuffing.

## 2. Clean Validation & NoSQL Injection Prevention
```js
const createRoomSchema = z.object({
  name: z.string().trim().min(2).max(80),
});
```
- **Never** pass unvalidated `req.body` directly into `Model.find(req.body)` or `findOneAndUpdate` — attackers can inject `{ "$gt": "" }` operators!
- Always validate with **Zod / Joi** schemas and centralize async error middleware.$md$,
    'Topic 2: Express.js & Backend Security',
    $json$[
      {"title":"Middleware Pipeline, Helmet, CORS & Rate Limiting","summary":"Lock down Express APIs before deploying publicly.","videoUrl":"https://www.youtube.com/embed/7H_QH9nipNs","duration":"25m","keyTakeaways":["Cap express.json body size","Rate limit auth and expensive endpoints"]},
      {"title":"Preventing NoSQL Injection with Zod & Mongoose Sanitization","summary":"Validate every input shape explicitly instead of trusting req.body.","videoUrl":"https://www.youtube.com/embed/Oe421EPjeBE","duration":"22m","keyTakeaways":["Never pass raw req.body into Mongo queries","Explicitly pick updatable fields"]},
      {"title":"Centralized Async Error Handlers & Structured Logging","summary":"Avoid unhandled Promise rejections crashing Node servers.","videoUrl":"https://www.youtube.com/embed/L72fhGm1tfE","duration":"20m","keyTakeaways":["Handle operational vs programmer errors","Redact tokens/secrets from logs"]}
    ]$json$::jsonb,
    NULL,
    67,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000021',
    'a0000000-0000-0000-0000-000000000004',
    'React 18 Hooks, State Management & Accessible Tailwind Architecture',
    3,
    'https://www.youtube.com/embed/w7ejDZ8SWv8',
    $md$# React 18 & Tailwind UI Architecture — Detailed Study Notes

## 1. Preventing Stale Closures & Unnecessary Re-renders
- Keep `useEffect` dependencies honest and clean up event listeners / WebSocket subscriptions inside the return cleanup function!
- Split **Server State** (React Query / SWR) from **Client UI State** (`useState` / `useReducer` / Zustand).

## 2. Optimistic UI & Resilient Forms
- Validate forms cleanly with React Hook Form + Zod.
- On real-time collaborative apps, handle connection drops (`reconnecting` indicator), debounce rapid canvas/editor saves, and never store unescaped HTML via `dangerouslySetInnerHTML`.$md$,
    'Topic 3: Modern React 18 Frontend',
    $json$[
      {"title":"React 18 Effects, Cleanup & Custom Hooks","summary":"Eliminate listener leaks and race conditions in asynchronous components.","videoUrl":"https://www.youtube.com/embed/w7ejDZ8SWv8","duration":"30m","keyTakeaways":["Always clean up timers and socket listeners","Guard async fetches against stale unmounts"]},
      {"title":"Server State Caching with TanStack Query & Optimistic Updates","summary":"Deliver snappy UI feedback with automatic rollback on failure.","videoUrl":"https://www.youtube.com/embed/r8Dg0KVnfMA","duration":"24m","keyTakeaways":["Keep fetched data out of global Redux boilerplate","Invalidate targeted cache keys cleanly"]},
      {"title":"Responsive Tailwind Design Systems & Form Accessibility","summary":"Build clean keyboard-navigable SaaS UIs with consistent tokens.","videoUrl":"https://www.youtube.com/embed/pfaSUYaSgRo","duration":"20m","keyTakeaways":["Use semantic <form> & <button type>","Provide clear loading and empty states"]}
    ]$json$::jsonb,
    NULL,
    74,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000401',
    'a0000000-0000-0000-0000-000000000004',
    'Practice Set 1: MongoDB Indexing, Express Security & React Hooks',
    4,
    NULL,
    $md$# Mid-Track MERN Practice Set

Complete this 8-question assessment (`>= 60%`) covering MongoDB ESR indexing, NoSQL injection defense, Express hardening, and React 18 cleanup patterns before advancing to Node.js Event Loop & Socket.io.$md$,
    'Practice Assessment 1',
    $json$[{"title":"Scenario Quiz: MongoDB, Express & React 18","summary":"8 full-stack JavaScript debugging MCQs with explanations.","videoUrl":"","duration":"15m","keyTakeaways":["Pass threshold: 60%","Detailed explanation per question"]}] $json$::jsonb,
    $json$
    {
      "title": "Practice Set 1: MongoDB, Express & React",
      "passingScore": 60,
      "questions": [
        {"id":"m1","question":"Which MongoDB compound index key ordering follows the ESR (Equality, Sort, Range) rule for finding active workspace tasks sorted newest-first?","options":["{ updatedAt: -1, workspaceId: 1 }","{ workspaceId: 1, status: 1, updatedAt: -1 }","{ title: 'text' } only","{ _id: 1 }"],"correctIndex":1,"explanation":"Equality filters (`workspaceId`, `status`) come first, followed by Sort (`updatedAt: -1`) so MongoDB reads pre-sorted index keys."},
        {"id":"m2","question":"What critical vulnerability happens if an Express login route runs `User.findOne({ email: req.body.email })` without validating `typeof email === 'string'`?","options":["React CSS breaks","A client sending `{ \"$ne\": null }` can trigger NoSQL operator injection unless validated cleanly with Zod/schema guards","Node event loop hangs forever","MongoDB disables indexes"],"correctIndex":1,"explanation":"Validating input types strictly via Zod ensures objects containing `$` operators are rejected immediately."},
        {"id":"m3","question":"Why should growing lists like millions of chat messages NOT be stored as an embedded array inside a single `Workspace` document?","options":["MongoDB forbids arrays in schemas","BSON documents have a hard 16MB size limit and unbounded growth harms write amplification & indexing","Express cannot serialize arrays","JWT breaks when arrays exceed 10 items"],"correctIndex":1,"explanation":"Store unbounded `1:Many` items in a separate indexed collection referencing `workspaceId`."},
        {"id":"m4","question":"Why must a React `useEffect` registering a Socket.io listener return a cleanup function calling `socket.off(...)`?","options":["Tailwind requires it","Without cleanup, re-renders or React StrictMode double-mounts attach duplicate listeners causing repeated events and memory leaks","Axios throws 404","Vite blocks production build"],"correctIndex":1,"explanation":"Cleaning up subscriptions on unmount/re-run guarantees exactly one active listener."},
        {"id":"m5","question":"Which middleware setting protects an Express API from huge JSON memory exhaustion attacks?","options":["`express.json({ limit: '100kb' })`","`app.set('trust proxy', false)`","Disabling CORS","Returning `204 No Content`"],"correctIndex":0,"explanation":"Explicit body size limits reject oversized payloads before JSON parsing consumes server RAM."},
        {"id":"m6","question":"Why should `$match` appear as early as possible in a MongoDB Aggregation Pipeline?","options":["`$match` cannot run after `$project`","Early `$match` utilizes collection indexes and minimizes the documents flowing through expensive `$group`/`$lookup` stages","Mongoose requires `$match` first always","It encrypts fields automatically"],"correctIndex":1,"explanation":"Filtering early drastically lowers memory and CPU cost across downstream pipeline stages."},
        {"id":"m7","question":"In a React 18 SaaS app, what belongs inside `@tanstack/react-query` vs local `useState`?","options":["CSS colors in React Query","Remote API entities/caching in React Query; ephemeral inputs/modals/toggles in local `useState`","JWT secrets in URL params","Passwords in Redux"],"correctIndex":1,"explanation":"Separating server cache management from local UI state eliminates stale sync bugs."},
        {"id":"m8","question":"How does CORS `credentials: true` behave when paired with `origin: '*'` in Express?","options":["Allows every website cleanly","Browsers block credentialed wildcard responses; you must specify exact trusted origin strings","Automatically enables HTTPS","Deletes cookies"],"correctIndex":1,"explanation":"Credentialed requests require an exact matching origin (never `*`)."}
      ]
    }$json$::jsonb,
    20,
    'MOCK_TEST'
),
(
    'b0000000-0000-0000-0000-000000000022',
    'a0000000-0000-0000-0000-000000000004',
    'Node.js Event Loop, JWT Refresh Rotation & RBAC',
    5,
    'https://www.youtube.com/embed/Oe421EPjeBE',
    $md$# Node.js Async Internals & Authentication Architecture — Detailed Study Notes

## 1. Node.js Event Loop & Non-Blocking Rules
- Keep JavaScript call-stack work short (`<10ms`): never execute synchronous `crypto.pbkdf2Sync`, huge `JSON.parse`, or `fs.readFileSync` inside request handlers.
- Use async promises (`bcrypt.hash`, `fs/promises`) and `cluster`/worker threads only for CPU-intensive tasks.

## 2. Access + Refresh Token Auth Pattern
- Short-lived Access Token (`15m`) + rotating Refresh Token stored hashed in DB (`HttpOnly`, `Secure`, `SameSite=Lax` cookie or revocable store).
- Enforce workspace/room membership authorization on EVERY REST & WebSocket event — never rely solely on hiding buttons in React!$md$,
    'Topic 4: Node.js Runtime & Authentication',
    $json$[
      {"title":"Event Loop Phases, Microtasks & Avoiding Call-Stack Blocking","summary":"Keep Express event-loop latency low under concurrent traffic.","videoUrl":"https://www.youtube.com/embed/Oe421EPjeBE","duration":"28m","keyTakeaways":["Avoid *Sync filesystem/crypto calls on routes","Monitor event loop lag"]},
      {"title":"JWT Access + Refresh Rotation & HttpOnly Cookie Security","summary":"Protect user sessions against XSS and stolen token reuse.","videoUrl":"https://www.youtube.com/embed/mbsmsi7l3r4","duration":"24m","keyTakeaways":["Rotate and hash refresh tokens","Keep access token expiry short"]},
      {"title":"Multi-Tenant RBAC Middleware Across Rooms & Workspaces","summary":"Verify user membership server-side on every resource mutation.","videoUrl":"https://www.youtube.com/embed/f2EqECiTBL8","duration":"22m","keyTakeaways":["Never trust client-passed role flags","Check membership on both REST and WS events"]}
    ]$json$::jsonb,
    NULL,
    74,
    'VIDEO'
),
(
    'b0000000-0000-0000-0000-000000000023',
    'a0000000-0000-0000-0000-000000000004',
    'Socket.io Real-Time Collaboration, Rooms & Scaling Presence',
    6,
    'https://www.youtube.com/embed/ZKEqqIO7n-k',
    $md$# Real-Time Collaboration with Socket.io — Detailed Study Notes

## 1. Authenticated WebSocket Handshakes & Room Authorization
- Authenticate sockets in `io.use((socket, next) => ...)` by verifying the JWT BEFORE accepting events.
- On `socket.on('join-room', roomId)`, verify DB membership BEFORE calling `socket.join(roomId)`!

## 2. Conflict Handling, Debounced Persistence & Scaling
- Emit lightweight delta/cursor updates (`socket.to(roomId).emit(...)`) rather than re-saving full MongoDB documents on every keystroke; persist snapshots via debounce/interval.
- When running multiple Node replicas behind a load balancer, attach `@socket.io/redis-adapter` so events broadcast seamlessly across instances.$md$,
    'Topic 5: WebSockets & Real-Time Sync',
    $json$[
      {"title":"Socket.io Auth Middleware & Room-Level Authorization","summary":"Authenticate WebSocket handshakes and guard room joins strictly.","videoUrl":"https://www.youtube.com/embed/ZKEqqIO7n-k","duration":"28m","keyTakeaways":["Verify JWT in io.use()","Authorize room membership before socket.join()"]},
      {"title":"Presence Cursors, Typing Indicators & Debounced Mongo Persistence","summary":"Deliver 60fps collaborative UX without overloading MongoDB.","videoUrl":"https://www.youtube.com/embed/1BfCnjr_Vjg","duration":"24m","keyTakeaways":["Broadcast ephemeral cursors volatile/unpersisted","Debounce durable document snapshots"]},
      {"title":"Scaling Socket.io Horizontally with Redis Pub/Sub Adapter","summary":"Sync rooms across multiple Node containers cleanly.","videoUrl":"https://www.youtube.com/embed/C5ot9dYOD5s","duration":"20m","keyTakeaways":["Use Redis adapter for multi-instance fanout","Handle reconnect state sync gracefully"]}
    ]$json$::jsonb,
    NULL,
    72,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000402',
    'a0000000-0000-0000-0000-000000000004',
    'Practice Set 2: Node Event Loop, JWT & Real-Time WebSockets',
    7,
    NULL,
    $md$# Pre-Capstone MERN Assessment: Auth, Runtime & Socket.io Scaling

Pass this 8-question assessment (`>= 60%`) to unlock your **Real-Time SaaS Collaboration & Whiteboard Platform Capstone Project**.$md$,
    'Practice Assessment 2',
    $json$[{"title":"Real-Time Architecture & Security Check","summary":"8 scenario MCQs covering JWT, Socket.io auth, Redis adapter, and Vercel/API deployment.","videoUrl":"","duration":"15m","keyTakeaways":["Unlocks Real-Time MERN Capstone","Verify scaling and security skills"]}] $json$::jsonb,
    $json$
    {
      "title": "Practice Set 2: Node.js, Auth & Socket.io",
      "passingScore": 60,
      "questions": [
        {"id":"m9","question":"Where should JWT authentication and workspace membership checks be enforced in a Socket.io real-time app?","options":["Only inside React route guards","In `io.use(...)` handshake middleware AND inside server `join-room`/mutation handlers before calling `socket.join()`","Inside Tailwind CSS classes","Inside `package.json`"],"correctIndex":1,"explanation":"Malicious clients can connect directly to WebSocket endpoints via curl/scripts, so server-side auth & room ACL checks are mandatory."},
        {"id":"m10","question":"What problem occurs if two Node.js containers run Socket.io behind a load balancer WITHOUT a Redis adapter?","options":["MongoDB deletes documents","A user connected to Container A will not receive room broadcasts sent by a user connected to Container B","React fails to render SVG","Express rejects GET requests"],"correctIndex":1,"explanation":"`@socket.io/redis-adapter` bridges pub/sub broadcasts across multiple server instances cleanly."},
        {"id":"m11","question":"Why should every mouse-move or keystroke in a collaborative canvas NOT execute an immediate `MongoDB updateOne`?","options":["MongoDB forbids fast writes cleanly","Rapid unthrottled writes exhaust DB connections/IOPS; broadcast deltas immediately over sockets and debounce durable snapshots","Socket.io ignores keystrokes","JWT expires per keystroke"],"correctIndex":1,"explanation":"Broadcast ephemeral states directly in-memory over rooms and debounce periodic durable saves to MongoDB."},
        {"id":"m12","question":"Why is `crypto.pbkdf2Sync` inside an Express request handler dangerous under load?","options":["It weakens password entropy","It blocks the single Node.js event loop thread, stalling every other concurrent user","It bypasses HTTPS","It prints secrets to React"],"correctIndex":1,"explanation":"Prefer asynchronous hashing (`bcrypt.hash` / `scrypt`) so the event loop stays responsive."},
        {"id":"m13","question":"Why use `socket.to(roomId).emit(...)` instead of `io.to(roomId).emit(...)` for broadcasting live cursor position?","options":["`socket.to` skips sending the sender their own redundant cursor echo","`io.to` deletes the room","`socket.to` disables auth","They are completely identical"],"correctIndex":0,"explanation":"`socket.to(room)` sends to everyone in the room except the originating socket, avoiding redundant UI echo."},
        {"id":"m14","question":"When storing JWT tokens, why is an `HttpOnly` cookie safer against XSS than `localStorage`?","options":["Cookies encrypt MongoDB automatically","Client-side JavaScript (`document.cookie`) cannot read `HttpOnly` cookies even if an XSS payload runs","`localStorage` deletes data every 5 seconds","Cookies bypass CORS completely"],"correctIndex":1,"explanation":"`HttpOnly` flags prevent scripts injected via XSS from exfiltrating sensitive tokens directly."},
        {"id":"m15","question":"When deploying a MERN collaborative app with React on Vercel and Express+Socket.io on Render/Railway, what must you verify?","options":["Only run `npm run dev` on localhost","Configure CORS allowed origin cleanly to your live Vercel URL and set `VITE_API_URL` / `VITE_WS_URL` in Vercel env vars","Hardcode `http://localhost:5000` in React","Upload `.env` publicly to GitHub"],"correctIndex":1,"explanation":"Production React apps on Vercel need explicit live API/WebSocket URLs and matching backend CORS whitelisting."},
        {"id":"m16","question":"When are Dual Certificates unlocked on PrepLens Academy after finishing the MERN track?","options":["Only after creating an account","Only after Admin inspects and approves both your public GitHub Repository URL and live Vercel Deployment URL on the Capstone module","Before completing the practice sets","After viewing Module 1 only"],"correctIndex":1,"explanation":"Admin verifies working code + live deployment before approving the capstone and unlocking Course + Virtual Internship certificates."}
      ]
    }$json$::jsonb,
    20,
    'MOCK_TEST'
),
(
    'b0000000-0000-0000-0000-000000000403',
    'a0000000-0000-0000-0000-000000000004',
    'Real-Time SaaS System Design & Full-Stack Deployment Checklist',
    8,
    'https://www.youtube.com/embed/R8_veQiYBjI',
    $md$# MERN SaaS Blueprint & Deployment Guide

Lock in your capstone implementation cleanly:
1. **Workspaces & RBAC:** Authenticated users create workspaces, invite members, and manage permissions.
2. **Real-Time Sync:** Live collaborative document/whiteboard room using Socket.io (`join-room`, active user presence list, live edits) with debounced MongoDB persistence.
3. **Production Deployment:** Deploy React frontend to **Vercel**, Express + Socket.io backend to Render/Railway/Fly.io with MongoDB Atlas, and verify multi-tab sync live!

Complete this briefing to unlock your **Real-Time MERN Capstone Project Assignment**. $md$,
    'Topic 6: Architecture & Capstone Prep',
    $json$[
      {"title":"Designing Collaborative Room State & Conflict Safety","summary":"Architect clean room events, presence indicators, and MongoDB snapshots.","videoUrl":"https://www.youtube.com/embed/1BfCnjr_Vjg","duration":"20m","keyTakeaways":["Authenticate WebSocket rooms server-side","Debounce DB writes cleanly"]},
      {"title":"Deploying React Frontend on Vercel + Express Socket API on Cloud","summary":"Verify CORS, WSS TLS sockets, and environment variables live.","videoUrl":"https://www.youtube.com/embed/7t2alSnE2-I","duration":"18m","keyTakeaways":["Use wss:// in production HTTPS","Test live Vercel collaboration across 2 tabs"]}
    ]$json$::jsonb,
    NULL,
    38,
    'LESSON'
),
(
    'b0000000-0000-0000-0000-000000000024',
    'a0000000-0000-0000-0000-000000000004',
    'Real-Time Capstone Project: Real-Time SaaS Collaboration & Whiteboard Platform',
    9,
    'https://github.com/devlens-ai/mern-saas-collaboration-starter',
    $md$# Real-Time Capstone Project Assigned: SaaS Collaboration & Live Whiteboard Platform

Congratulations on completing all MERN Full Stack modules and practice assessments! Your **real-time capstone project** is now allotted.

## Assigned Task Brief
Build and deploy a **Multi-Tenant Real-Time Collaboration & Canvas/Document Workspace** using MongoDB, Express.js, React 18, Node.js, Tailwind CSS, and Socket.io — live deployed on Vercel.

### Mandatory Deliverables Checklist
1. **Authentication & RBAC:** Secure signup/login (bcrypt + JWT), workspace creation, and room access authorization checks.
2. **Live Real-Time Sync:** Socket.io collaborative editing / drawing / task updates synced across connected users + live active participants list.
3. **Durable Persistence & Indexing:** MongoDB schemas with proper indexes and debounced state snapshots.
4. **Live Frontend (Vercel) + Public GitHub Repo:** Deploy the React SaaS app cleanly on Vercel and push full source code + `README.md` to a public GitHub repo.

### Admin Verification & Dual Credentials Rule
- Submit both **GitHub Repository URL** AND **Live Deployment (Vercel) URL** (both are mandatory).
- After Admin inspects your GitHub code & live Vercel app and clicks **Approve**, you earn **+100 XP** + **Course Completion Certificate** + **Virtual Internship Experience Certificate**.$md$,
    'Real-Time Capstone Allotment',
    $json$[{"title":"Milestone A: Express + MongoDB + Socket.io Backend","summary":"Implement JWT auth, room authorization, real-time sync, and MongoDB indexes.","videoUrl":"","duration":"120m","keyTakeaways":["Validate payloads with Zod","Guard Socket.io rooms server-side"]},{"title":"Milestone B: React UI on Vercel + GitHub Submission","summary":"Deploy live collaboration UI to Vercel, test multi-tab sync, and submit both URLs.","videoUrl":"","duration":"90m","keyTakeaways":["Both GitHub Repo and Live Vercel URL mandatory","Include architecture + setup in README.md"]}] $json$::jsonb,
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
