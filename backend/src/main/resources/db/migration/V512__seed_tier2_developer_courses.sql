-- V512: Seed Tier 2 Specialized Developer Academy Courses (Tracks 9-12) with Topics, Subtopics, Verified YouTube Lectures, Master Notes, Practice Sets & Capstones

-- ============================================================================
-- TRACK 9: MASTER IN CYBERSECURITY, ETHICAL HACKING & WEB/API PENTESTING
-- ============================================================================
INSERT INTO course (id, title, description, price, is_published, created_at)
VALUES (
    'a0000000-0000-0000-0000-000000000009',
    'Master in Cybersecurity, Ethical Hacking & Web/API Pentesting',
    'Master Networking/TLS, Linux security, OWASP Top 10, API/JWT pentesting, SQLi/XSS mitigation, and DevSecOps. Build a Security Header & API Audit Portal.',
    99900,
    TRUE,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    price = EXCLUDED.price,
    is_published = EXCLUDED.is_published;

INSERT INTO module (id, course_id, title, order_index, content_url, text_content, topic_group, subtopics_json, quiz_data, estimated_minutes, type)
VALUES
(
    'b0000000-0000-0000-0009-000000000001',
    'a0000000-0000-0000-0000-000000000009',
    'Security Foundations: Networking, TLS 1.3 & Threat Modeling',
    1,
    'https://www.youtube.com/embed/3Kq1MIfTWCE',
    $notes$
# Security Foundations: Networking, TLS 1.3 & Threat Modeling

## 1. CIA Triad, Defense-in-Depth & STRIDE Threat Modeling
Security is engineering risk reduction, not just buying firewalls. **STRIDE** systematically flags flaws during design before a line of code ships:
- **S**poofing (Identity forgery) -> Strong AuthN, MFA, JWT signature checks.
- **T**ampering (Modified payloads) -> TLS 1.3 encryption + HMAC signatures.
- **R**epudiation (Denying actions) -> Immutable append-only audit logs with `userId` & IP.
- **I**nformation Disclosure -> Strict DTOs (no leaked stack traces/PII), least privilege.
- **D**enial of Service -> Rate limiting, bounded body sizes (`1 MB`), query timeouts.
- **E**levation of Privilege -> Server-side RBAC + IDOR object ownership checks.

## 2. TLS Handshake & HTTP Security Headers

| HTTP Security Header | Exact Protection | Recommended Value |
| --- | --- | --- |
| `Strict-Transport-Security` | Forces HTTPS & blocks SSL downgrade MITM | `max-age=31536000; includeSubDomains` |
| `Content-Security-Policy` | Blocks inline XSS script execution | Restrictive `default-src 'self'` |
| `X-Content-Type-Options` | Stops browser MIME-sniffing script disguise | `nosniff` |
| `X-Frame-Options` | Prevents Clickjacking iframe overlays | `DENY` or `SAMEORIGIN` |

> **Ethical Hacking Rule:** Always test *strictly within authorized lab environments or explicitly scoped bug-bounty programs* — unauthorized scanning is illegal under cyber laws!
$notes$,
    'Topic 1: Networking & Threat Modeling',
    $json$[
      {"title":"Network Penetration Testing & Security Fundamentals","summary":"Master TCP/IP enumeration, TLS guarantees, and structured attack surfaces.","videoUrl":"https://www.youtube.com/embed/3Kq1MIfTWCE","duration":"45m","keyTakeaways":["Inspect exposed TCP services with nmap responsibly","Model threats cleanly with STRIDE before shipping"]},
      {"title":"Linux Privilege & Operating System Hardening","summary":"Understand UID/GID permissions, sudoers hygiene, and service isolation.","videoUrl":"https://www.youtube.com/embed/lZAoFs75_cs","duration":"32m","keyTakeaways":["Audit SUID binaries and open ports via ss -tulpn","Run internet-facing daemons strictly non-root"]}
    ]$json$::jsonb,
    NULL,
    75,
    'LESSON'
),
(
    'b0000000-0000-0000-0009-000000000002',
    'a0000000-0000-0000-0000-000000000009',
    'OWASP Top 10 Exploits & Defenses: SQLi, XSS, CSRF & SSRF',
    2,
    'https://www.youtube.com/embed/2_lswM1S264',
    $notes$
# OWASP Top 10: Exploits & Parameterized Defenses

## 1. Injection (SQLi / NoSQLi) & Stored XSS
- **SQL Injection Root Cause**: Concatenating untrusted user input directly into SQL strings (`"SELECT * FROM users WHERE email = '" + input + "'"`) mixes *code* and *data*!
- **Absolute Cure**: **Parameterized Prepared Statements** (`PreparedStatement` / JPA named params `:email`) enforce driver-level separation between query AST and string literal!
- **Stored XSS**: Never render untrusted strings through `innerHTML` / `dangerouslySetInnerHTML`. React's `{value}` auto-escapes cleanly unless overridden explicitly!

```java
// VULNERABLE: String concatenation permits ' OR '1'='1
// jdbc.queryForList("SELECT * FROM users WHERE email = '" + email + "'");

// SAFE: Parameterized PreparedStatement treats input strictly as literal data
String sql = "SELECT id, email, role FROM users WHERE email = :email";
namedJdbc.query(sql, Map.of("email", userEmail), rowMapper);
```

## 2. SSRF (Server-Side Request Forgery)
When a backend accepts user URLs to fetch webhooks/avatars/link previews (`POST /api/preview { url }`), attackers pass `http://169.254.169.254/latest/meta-data/` to steal cloud AWS IAM credentials! Always resolve DNS first, reject private/loopback/link-local IPs (`10.0.0.0/8`, `127.0.0.1`, `169.254.169.254`), and disable auto-redirects on internal fetchers!

> **Production Pitfall:** Client-side React validation can NEVER stop SQLi/SSRF — attackers send raw `curl` requests directly to your backend API! Always validate & sanitize server-side.
$notes$,
    'Topic 2: OWASP Top 10 Web Vulnerabilities',
    $json$[
      {"title":"Web Application Penetration Testing Deep Dive","summary":"Understand SQL injection, XSS payloads, CSRF tokens, and parameter tampering.","videoUrl":"https://www.youtube.com/embed/2_lswM1S264","duration":"45m","keyTakeaways":["Use parameterized queries everywhere without exception","Escape untrusted HTML and enforce strict CSP headers"]},
      {"title":"7 Security Mistakes Every Developer Must Avoid","summary":"Spot CORS misconfigurations, SSRF, and leaked client secrets fast.","videoUrl":"https://www.youtube.com/embed/4YOpILi9Oxs","duration":"15m","keyTakeaways":["Block private RFC1918 & cloud metadata IPs in outbound fetchers","Never store API keys inside browser bundles"]}
    ]$json$::jsonb,
    NULL,
    60,
    'LESSON'
),
(
    'b0000000-0000-0000-0009-000000000003',
    'a0000000-0000-0000-0000-000000000009',
    'API Security, Broken Object Auth (IDOR) & JWT Pentesting',
    3,
    'https://www.youtube.com/embed/F5KJVuii0Yw',
    $notes$
# API Security: IDOR, Mass Assignment & JWT Auditing

## 1. Broken Object-Level Authorization (BOLA / IDOR) — OWASP API #1
Checking *only* `"Is the user logged in?"` is NOT enough! If `GET /api/v1/orders/9842` accepts any authenticated user's JWT and returns another customer's order without verifying `order.getUserId().equals(principal.getId())`, that is a **critical IDOR data breach**!

```java
public OrderDto getMyOrder(UUID orderId, UUID authenticatedUserId) {
    Order order = orderRepo.findById(orderId)
        .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
    if (!order.getUser().getId().equals(authenticatedUserId)) {
        throw new AccessDeniedException("Forbidden: resource belongs to another user");
    }
    return mapper.toDto(order);
}
```

## 2. Top JWT & CORS Pitfalls

| Flaw | How Attackers Exploit | Hardened Defense |
| --- | --- | --- |
| Weak HMAC Secret (`"secret123"`) | Offline dictionary brute force signs arbitrary ADMIN tokens | 256-bit cryptographically random secret from KMS/env |
| Missing `userId` Ownership Check | Enumerates `/users/1001`..`/users/1999` sequentially | Enforce tenant/owner `WHERE` predicate + UUID v4 IDs |
| Reflected `Origin` + `Allow-Credentials: true` | Any malicious domain triggers credentialed XHR reads | Explicit strict origin allowlist only |

> **AppSec Rule:** Return opaque `404` or `403` cleanly without leaking whether another user's private resource exists!
$notes$,
    'Topic 3: API Pentesting & Auth Hardening',
    $json$[
      {"title":"Web App & API Vulnerabilities — DevSecOps Labs","summary":"Audit broken authorization (BOLA/IDOR), JWT tampering, and rate limiting.","videoUrl":"https://www.youtube.com/embed/F5KJVuii0Yw","duration":"42m","keyTakeaways":["Verify ownership on every object-level endpoint","Test API endpoints explicitly for IDOR and Mass Assignment"]}
    ]$json$::jsonb,
    NULL,
    55,
    'LESSON'
),
(
    'b0000000-0000-0000-0009-000000000004',
    'a0000000-0000-0000-0000-000000000009',
    'Practice Set 1: OWASP Top 10, IDOR & Injection Mitigation',
    4,
    NULL,
    'Assess your vulnerability analysis, secure coding, and API pentesting mastery.',
    'Practice Assessment 1',
    NULL,
    $json$
    {
      "title": "AppSec & OWASP Top 10 Check",
      "passingScore": 60,
      "questions": [
        {"id":"cy1","question":"Which vulnerability allows an authenticated user to view another customer invoice simply by changing ?invoiceId=102 to 103?","options":["Cross-Site Scripting (XSS)","Broken Object-Level Authorization (BOLA / IDOR)","Clickjacking","DNS Cache Poisoning"],"correctIndex":1,"explanation":"Missing server-side ownership checks on resource IDs cause IDOR/BOLA (OWASP API1)."},
        {"id":"cy2","question":"What is the definitive code-level fix against SQL Injection?","options":["Stripping quotes with regex only","Using Parameterized Prepared Statements / bind variables","Encoding HTML entities","Enabling GZIP compression"],"correctIndex":1,"explanation":"Parameterized queries keep SQL syntax separate from bound literal values at the protocol level."},
        {"id":"cy3","question":"Which cloud metadata IP must SSRF URL fetchers strictly block?","options":["8.8.8.8","169.254.169.254 (and RFC1918 private subnets)","1.1.1.1","208.67.222.222"],"correctIndex":1,"explanation":"Cloud instance metadata services on 169.254.169.254 expose temporary IAM tokens to SSRF."},
        {"id":"cy4","question":"Which HTTP response header instructs browsers not to load the site inside attacker-controlled iframes?","options":["Accept-Encoding","X-Frame-Options: DENY (or CSP frame-ancestors)","X-Powered-By","ETag"],"correctIndex":1,"explanation":"Blocking framing prevents Clickjacking UI-redressing attacks."},
        {"id":"cy5","question":"Why is returning Access-Control-Allow-Origin: * alongside Access-Control-Allow-Credentials: true forbidden/dangerous?","options":["Breaks CSS flexbox","Would expose authenticated API responses to any arbitrary third-party website","Disables HTTPS","Breaks JSON parsing"],"correctIndex":1,"explanation":"Browsers disallow wildcard with credentials, and reflecting arbitrary Origin with credentials enables full cross-site data theft."}
      ]
    }$json$::jsonb,
    20,
    'MOCK_TEST'
),
(
    'b0000000-0000-0000-0009-000000000005',
    'a0000000-0000-0000-0000-000000000009',
    'DevSecOps Automation: SAST, Dependency CVEs, Secrets Scanning & Container Audits',
    5,
    'https://www.youtube.com/embed/fNzpcB7ODxQ',
    $notes$
# DevSecOps Automation: Shift-Left Security in CI/CD

## 1. Automated CI Security Pipeline Gates
Catching CVEs and leaked `.env` API keys during Pull Requests costs 100x less than responding to a live production breach:
- **Secrets Scanning (`gitleaks` / `trufflehog`)**: Blocks commits containing AWS/Groq/JWT keys before hitting `main`. Remember: deleting a secret in commit #2 still leaves it inside commit #1's git history — **always rotate leaked keys immediately**!
- **SCA Dependency Audits (`npm audit`, `OWASP Dependency-Check`, `Trivy`)**: Flags known vulnerable third-party libraries cleanly.
- **SAST Static Rules (`Semgrep` / `CodeQL`)**: Detects unsafe sinks (`exec()`, `innerHTML`, unparameterized SQL) automatically on every PR.

> **Incident Response Rule:** Rotate compromised secrets *first*, revoke active sessions, then audit logs & patch the entry vector!
$notes$,
    'Topic 4: DevSecOps & CI Security Gates',
    $json$[
      {"title":"Ethical Hacking & Vulnerability Discovery Workflow","summary":"Connect reconnaissance, manual verification, and automated CI security remediation.","videoUrl":"https://www.youtube.com/embed/fNzpcB7ODxQ","duration":"45m","keyTakeaways":["Run gitleaks + Trivy checks inside GitHub Actions","Rotate any accidentally committed secret immediately"]}
    ]$json$::jsonb,
    NULL,
    55,
    'LESSON'
),
(
    'b0000000-0000-0000-0009-000000000006',
    'a0000000-0000-0000-0000-000000000009',
    'Password Storage (Argon2/Bcrypt), Rate Limiting & Audit Logging',
    6,
    'https://www.youtube.com/embed/v7BNtpw53AA',
    $notes$
# Authentication Hardening, Password Hashing & Audit Trails

## 1. Slow Salted Password Hashing vs Fast Checksums
Never hash passwords with `SHA-256` or `MD5` — modern GPUs test billions of SHA-256 guesses per second! Use memory-hard slow algorithms with automatic per-user cryptographic salts: **`Argon2id`** (preferred) or **`BCrypt` (cost factor 12)**.

## 2. Security Audit Checklist Before Launch
1. Enforce account lockout / exponential sliding-window rate limits on `/login`, `/forgot-password`, and OTP endpoints.
2. Never put sensitive PII (`password`, `jwt`, `token`) inside URL query strings (query params get logged in proxies & browser history!).
3. Issue cryptographically random `HttpOnly; Secure; SameSite=Lax` refresh cookies.

> **Compliance Tip:** Mask sensitive headers (`Authorization`) and secrets inside centralized log collectors!
$notes$,
    'Topic 5: Cryptographic Hygiene & Auditability',
    $json$[
      {"title":"Cybersecurity Engineering Roadmap & Career Readiness","summary":"Align pentesting fundamentals, defensive architecture, and security reporting.","videoUrl":"https://www.youtube.com/embed/v7BNtpw53AA","duration":"25m","keyTakeaways":["Use Argon2id or Bcrypt(12) for passwords, never SHA-256","Strip Authorization headers from debug logs"]}
    ]$json$::jsonb,
    NULL,
    40,
    'LESSON'
),
(
    'b0000000-0000-0000-0009-000000000007',
    'a0000000-0000-0000-0000-000000000009',
    'Practice Set 2: DevSecOps, Secrets Rotation & Auth Cryptography',
    7,
    NULL,
    'Verify your DevSecOps pipeline security, password cryptography, and remediation knowledge.',
    'Practice Assessment 2',
    NULL,
    $json$
    {
      "title": "DevSecOps & Cryptographic Hardening Quiz",
      "passingScore": 60,
      "questions": [
        {"id":"cs1","question":"An API key was committed accidentally in git commit #4 and removed in commit #5. What MUST the team do immediately?","options":["Nothing, commit #5 deleted it","Rotate/revoke the exposed key at the provider because commit #4 remains in git history","Rename the branch","Run npm audit"],"correctIndex":1,"explanation":"Removing a key in a follow-up commit does not erase git object history; immediate revocation is mandatory."},
        {"id":"cs2","question":"Which password hashing algorithm is specifically designed to resist GPU cracking via memory-hardness and configurable work factors?","options":["MD5","SHA-256 unsalted","Argon2id (or BCrypt cost >= 12)","Base64 encode"],"correctIndex":2,"explanation":"Argon2id and Bcrypt enforce intentional compute/memory cost plus unique random salts per password."},
        {"id":"cs3","question":"Why should JWTs or password reset tokens NEVER be sent inside URL query strings?","options":["URLs limit strings to 5 chars","Query strings persist plaintext in browser history, Referer headers, and proxy/access logs","HTTPS strips query strings","JSON rejects query tokens"],"correctIndex":1,"explanation":"Pass Bearer tokens in Authorization headers or POST bodies rather than URLs."},
        {"id":"cs4","question":"Which security tool scans container images and OS packages for known CVEs during CI?","options":["Prettier","Trivy","Tailwind","Postman"],"correctIndex":1,"explanation":"Trivy inspects container OS layers, dependencies, and misconfigurations in CI."},
        {"id":"cs5","question":"What does gitleaks detect automatically on Pull Requests?","options":["Slow SQL joins","Hardcoded credentials, private keys, and API tokens in commits","Broken CSS rules","Missing React keys"],"correctIndex":1,"explanation":"Secrets scanners flag entropy/pattern matches for API keys and private keys before merge."}
      ]
    }$json$::jsonb,
    20,
    'MOCK_TEST'
),
(
    'b0000000-0000-0000-0009-000000000008',
    'a0000000-0000-0000-0000-000000000009',
    'Building Safe Security Audit Portals & Capstone Launchpad',
    8,
    'https://www.youtube.com/embed/F5KJVuii0Yw',
    $notes$
# Safe Web Security Audit Architecture & Capstone Launchpad

## 1. Building Responsible Authorized Audit Tools
Your Capstone checks **passive / defensive security posture** safely: validating HTTPS/TLS presence, analyzing public HTTP Security Headers (`CSP`, `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`), scanning uploaded code snippets/configs statically for exposed secret patterns & anti-patterns (`eval()`, SQL concat), and computing a graded **Security Posture Score (0–100)** with actionable remediation patches!

> **SSRF Safeguard Required in Your Scanner:** Always block private/loopback IP ranges (`127.0.0.1`, `10.x`, `169.254.x`) cleanly before performing outbound header inspection!
$notes$,
    'Topic 6: Defensive Audit Platform Launchpad',
    $json$[
      {"title":"Designing a Safe Defensive Security Posture Scanner","summary":"Implement header checks, static secret scanning, SSRF protection, and audit reports.","videoUrl":"https://www.youtube.com/embed/F5KJVuii0Yw","duration":"20m","keyTakeaways":["Block RFC1918 & metadata IPs in URL inspectors","Output concrete code-level fix recommendations"]}
    ]$json$::jsonb,
    NULL,
    30,
    'LESSON'
),
(
    'b0000000-0000-0000-0009-000000000009',
    'a0000000-0000-0000-0000-000000000009',
    'Real-Time Capstone Project: Web Security Header, CORS & Vulnerability Audit Portal',
    9,
    NULL,
    $notes$
# Real-Time Capstone: Web Security Header, CORS & Vulnerability Audit Portal

## 1. Project Allocation Brief
Build and deploy a **Defensive Web Security Header, Secret Leak & OWASP Code Audit Portal** demonstrating AppSec fundamentals, safe outbound inspection (SSRF-hardened), and executive remediation reporting on Vercel.

## 2. Mandatory Acceptance Criteria
- **HTTP Security Header Inspector**: Analyze target public HTTPS URLs safely (rejecting localhost/private RFC1918/metadata IPs cleanly against SSRF!) and score `HSTS`, `CSP`, `X-Frame-Options`, `X-Content-Type-Options`, and `Referrer-Policy`.
- **Static Code & Secret Hygiene Scanner**: Scan pasted code/config samples locally/server-side for leaked key signatures, SQL string concatenation, `dangerouslySetInnerHTML`, and `eval()` sinks with line-level remediation snippets.
- **Executive Audit Report**: Interactive Security Score (`A–F` grade), severity breakdown, and exportable audit summary on Vercel.

## 3. Mandatory Submission Rules
| Gate | Requirement | Reward |
| --- | --- | --- |
| Public GitHub Repo | Clean scanner rules, SSRF guard tests, full frontend/API code & `README.md` | Required |
| Live Vercel URL | Deployed Audit Portal (`https://*.vercel.app`) with sample scans ready to run | Required |
| Admin Approval | Reviewed via `/admin/submissions` | Unlocks **Course Completion** + **Virtual Internship** Certificates |
$notes$,
    'Capstone Project: AppSec Audit Portal',
    $json$[
      {"title":"SSRF-Safe Header Inspector & Static Secret Rules","summary":"Defensive URL validation + SAST pattern engine with unit tests.","duration":"60m"},
      {"title":"Interactive Audit Dashboard on Vercel","summary":"Grade breakdown UI with remediation code snippets.","duration":"60m"}
    ]$json$::jsonb,
    NULL,
    180,
    'PROJECT'
)
ON CONFLICT (id) DO UPDATE SET
    course_id = EXCLUDED.course_id,
    title = EXCLUDED.title,
    order_index = EXCLUDED.order_index,
    content_url = EXCLUDED.content_url,
    text_content = EXCLUDED.text_content,
    topic_group = EXCLUDED.topic_group,
    subtopics_json = EXCLUDED.subtopics_json,
    quiz_data = EXCLUDED.quiz_data,
    estimated_minutes = EXCLUDED.estimated_minutes,
    type = EXCLUDED.type;

-- ============================================================================
-- TRACK 10: MASTER IN MOBILE APP DEVELOPMENT (REACT NATIVE, EXPO & TYPESCRIPT)
-- ============================================================================
INSERT INTO course (id, title, description, price, is_published, created_at)
VALUES (
    'a0000000-0000-0000-0000-000000000010',
    'Master in Mobile App Development (React Native, Expo & TypeScript)',
    'Master React Native, Expo Router file-based navigation, offline persistence, gestures/animations, and cross-platform builds. Build a FinTech Expense Split App.',
    99900,
    TRUE,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    price = EXCLUDED.price,
    is_published = EXCLUDED.is_published;

INSERT INTO module (id, course_id, title, order_index, content_url, text_content, topic_group, subtopics_json, quiz_data, estimated_minutes, type)
VALUES
(
    'b0000000-0000-0000-0010-000000000001',
    'a0000000-0000-0000-0000-000000000010',
    'React Native Core Primitives, Flexbox Layout & Platform APIs',
    1,
    'https://www.youtube.com/embed/0-S5a0eXPoc',
    $notes$
# React Native Core Primitives, Flexbox & Native Performance

## 1. Web DOM vs Native Views (`View`, `Text`, `Pressable`, `FlatList`)
React Native renders **real native UI primitives** (`UIView` on iOS, `android.view.View` on Android, DOM on Expo Web) rather than embedding a slow WebView!
- **Flexbox Differences**: Default `flexDirection` in React Native is `'column'` (not `'row'` like Web CSS!). Wrap interactive targets in `<Pressable>` with generous `hitSlop` (`>= 44x44pt`) and avoid `<ScrollView>` for long lists — always use virtualized **`<FlatList>`** (or `FlashList`) so off-screen items stay unmounted!

```tsx
import { FlatList, Pressable, Text, View } from 'react-native';

export function ExpenseList({ items, onSelect }: { items: Expense[]; onSelect: (id: string) => void }) {
  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <Pressable onPress={() => onSelect(item.id)} className="p-4 bg-white rounded-xl mb-2 border border-slate-200">
          <View className="flex-row justify-between items-center">
            <Text className="font-semibold text-slate-900">{item.title}</Text>
            <Text className="font-bold text-blue-600">INR {(item.amountPaise / 100).toFixed(2)}</Text>
          </View>
        </Pressable>
      )}
    />
  );
}
```

> **Mobile Performance Pitfall:** Rendering 500 items inside `<ScrollView>` mounts 500 native views upfront and spikes memory/frame drops! Always use `<FlatList>` with stable `keyExtractor`.
$notes$,
    'Topic 1: React Native Core & Layouts',
    $json$[
      {"title":"React Native Fundamentals & Core Components","summary":"Master View, Text, SafeAreaView, Pressable, and native Flexbox layout rules.","videoUrl":"https://www.youtube.com/embed/0-S5a0eXPoc","duration":"45m","keyTakeaways":["Remember default flexDirection is column in RN","Use FlatList for dynamic lists instead of ScrollView"]},
      {"title":"Responsive Cross-Platform App Foundations","summary":"Handle SafeAreaInsets, keyboard avoidance, and iOS/Android/Web differences.","videoUrl":"https://www.youtube.com/embed/VozPNrt-LfE","duration":"35m","keyTakeaways":["Wrap inputs cleanly in KeyboardAvoidingView","Target >= 44pt accessible touch areas"]}
    ]$json$::jsonb,
    NULL,
    80,
    'LESSON'
),
(
    'b0000000-0000-0000-0010-000000000002',
    'a0000000-0000-0000-0000-000000000010',
    'Expo Router File-Based Navigation, Tabs, Stacks & Deep Linking',
    2,
    'https://www.youtube.com/embed/Yh6Qlg2CYwQ',
    $notes$
# Expo Router: File-Based Navigation & Deep Linking

## 1. Unified App Routing Across iOS, Android & Web
**Expo Router** applies file-based URL routing (`app/(tabs)/index.tsx`, `app/groups/[id].tsx`, `_layout.tsx`) to native mobile! Every screen receives automatic URL deep-linking support (`myapp://groups/42` and `https://app.vercel.app/groups/42`) without fragile manual string navigation keys.

```tsx
// app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: '#2563EB' }}>
      <Tabs.Screen name="index" options={{ title: 'Overview' }} />
      <Tabs.Screen name="groups" options={{ title: 'Splits' }} />
      <Tabs.Screen name="activity" options={{ title: 'Activity' }} />
    </Tabs>
  );
}
```

## 2. Protected Auth Navigation Guards
Check hydrated auth token inside root `_layout.tsx` and use `<Redirect href="/login" />` or `router.replace('/(tabs)')` cleanly so pressing Android Hardware Back never returns to the login screen!

> **Navigation Tip:** Prefer `router.replace` after auth transitions and `router.push` for drill-down screens!
$notes$,
    'Topic 2: Expo Router Navigation',
    $json$[
      {"title":"Expo Router Layout Files & Architecture","summary":"Structure root Stacks, Tab Groups, and shared headers cleanly.","videoUrl":"https://www.youtube.com/embed/Yh6Qlg2CYwQ","duration":"18m","keyTakeaways":["Organize authenticated vs public routes via (auth)/(tabs) groups","Use router.replace after sign-in to clear auth history"]},
      {"title":"Complete Expo Router Tutorial with Dynamic Params","summary":"Type-safe typed routes, modals, and URL search parameters.","videoUrl":"https://www.youtube.com/embed/Z20nUdAUGmM","duration":"30m","keyTakeaways":["Validate dynamic [id] route params cleanly","Support deep links natively on mobile and web"]}
    ]$json$::jsonb,
    NULL,
    50,
    'LESSON'
),
(
    'b0000000-0000-0000-0010-000000000003',
    'a0000000-0000-0000-0000-000000000010',
    'State Sync, Offline Storage (SecureStore/SQLite) & Form Validation',
    3,
    'https://www.youtube.com/embed/mJ3bGvy0WAY',
    $notes$
# Mobile State, Secure Token Storage & Offline Persistence

## 1. Where Should Mobile Data Live?

| Storage Mechanism | Capacity & Encryption | Correct Use Case |
| --- | --- | --- |
| `expo-secure-store` (Keychain / Keystore) | Small (`~2 KB`), hardware-encrypted | JWT access/refresh tokens (NEVER put tokens in plain `AsyncStorage`!) |
| `AsyncStorage` / `MMKV` | Fast key-value unencrypted storage | Theme preference, onboarding seen flag |
| `expo-sqlite` / TanStack Query cache | Structured relational queries offline | Offline expenses, ledger drafts synced when online |

## 2. Integer Paise Math in FinTech Mobile Apps
Never compute split-bill amounts in IEEE-754 floats (`0.1 + 0.2 = 0.30000000000000004`!). Convert user rupees cleanly to **integer paise** (`Math.round(amount * 100)`) and distribute remainder `1` paise deterministically when dividing odd totals across `N` friends!

> **Mobile Security Rule:** Always store auth credentials in `expo-secure-store` on iOS/Android cleanly (falling back cleanly to memory/cookie checks on Expo Web).
$notes$,
    'Topic 3: Secure Storage & FinTech Logic',
    $json$[
      {"title":"Full React Native App with State & API Integration","summary":"Manage authenticated sessions, loading states, and clean mobile forms.","videoUrl":"https://www.youtube.com/embed/mJ3bGvy0WAY","duration":"45m","keyTakeaways":["Store JWT tokens in SecureStore, never unencrypted AsyncStorage","Perform split calculations in integer minor currency units"]}
    ]$json$::jsonb,
    NULL,
    55,
    'LESSON'
),
(
    'b0000000-0000-0000-0010-000000000004',
    'a0000000-0000-0000-0000-000000000010',
    'Practice Set 1: React Native Rendering, Expo Router & Secure Storage',
    4,
    NULL,
    'Test your React Native fundamentals, FlatList virtualization, Expo Router, and mobile security skills.',
    'Practice Assessment 1',
    NULL,
    $json$
    {
      "title": "React Native & Expo Core Check",
      "passingScore": 60,
      "questions": [
        {"id":"rn1","question":"Which component virtualizes long scrollable datasets smoothly without mounting 1,000 offscreen native views?","options":["ScrollView","FlatList / FlashList","View with overflow scroll","SafeAreaView"],"correctIndex":1,"explanation":"FlatList renders only visible viewport windows + small buffers, keeping RAM and FPS healthy."},
        {"id":"rn2","question":"Where should JWT refresh tokens be persisted on native iOS/Android builds?","options":["AsyncStorage plaintext JSON","expo-secure-store (Keychain / Keystore)","Component props","Global variable only"],"correctIndex":1,"explanation":"AsyncStorage is unencrypted on disk; expo-secure-store uses OS hardware keystore encryption."},
        {"id":"rn3","question":"What is the default Flexbox flexDirection in React Native View components?","options":["row","column","grid","inline-block"],"correctIndex":1,"explanation":"Mobile screens stack vertically by default (flexDirection: 'column')."},
        {"id":"rn4","question":"After signing in via Expo Router, why call router.replace('/(tabs)') instead of router.push?","options":["To change font family","So pressing Hardware Back doesn't navigate back onto the Login screen","To skip TypeScript checks","Required by CSS"],"correctIndex":1,"explanation":"replace swaps the current stack entry cleanly."},
        {"id":"rn5","question":"How should a FinTech expense splitter avoid 1-paise rounding drift when splitting 100 rupees among 3 members?","options":["Round down and lose 1 paise","Use integer paise arithmetic and allocate remainder paise deterministically","Use Math.random()","Store amounts as strings only"],"correctIndex":1,"explanation":"Integer paise sums always reconcile exact ledger balances to zero."}
      ]
    }$json$::jsonb,
    20,
    'MOCK_TEST'
),
(
    'b0000000-0000-0000-0010-000000000005',
    'a0000000-0000-0000-0000-000000000010',
    '60 FPS Native Animations, Gestures & Offline-First UX',
    5,
    'https://www.youtube.com/embed/obH0Po_RdWk',
    $notes$
# Native Animations, Gestures & Responsive Mobile UX

## 1. UI Thread Animations vs JS Thread Stutter
Never animate `Animated.timing` layout widths on the busy JS thread while API data parses — use native-driven **`Reanimated` worklets** (`useSharedValue`, `useAnimatedStyle` on UI thread) transforming **GPU-accelerated `transform` & `opacity`** for locked 60/120 FPS fluid transitions!

## 2. Offline-Aware UX Feedback
- Detect connectivity changes gracefully (`NetInfo`) and show a clean non-blocking offline banner instead of silent hangs.
- Debounce rapid taps cleanly on payment/settle buttons to avoid duplicate settlement submissions!

> **UX Detail:** Always test both narrow `360px` mobile screens AND wide desktop `Expo Web` layouts so your Vercel preview looks razor-sharp everywhere!
$notes$,
    'Topic 4: Native Performance & Animations',
    $json$[
      {"title":"Cross-Platform iOS, Android & Responsive Polishing","summary":"Optimize list scrolling, smooth transitions, and keyboard ergonomics.","videoUrl":"https://www.youtube.com/embed/obH0Po_RdWk","duration":"45m","keyTakeaways":["Animate transform/opacity on native UI thread","Handle narrow and desktop breakpoints cleanly"]}
    ]$json$::jsonb,
    NULL,
    55,
    'LESSON'
),
(
    'b0000000-0000-0000-0010-000000000006',
    'a0000000-0000-0000-0000-000000000010',
    'EAS Build, Store Readiness & Expo Web Deployment on Vercel',
    6,
    'https://www.youtube.com/embed/izZv6a99Roo',
    $notes$
# EAS Build, App Signing & Expo Web Static Export on Vercel

## 1. Shipping One Codebase to Stores + Live Web Demo (`npx expo export --platform web`)
Expo lets you publish production `.apk`/`.aab`/`.ipa` artifacts via **EAS Build** (`eas.json`) *and* export an instant static Web bundle (`dist/`) deployable directly to **Vercel** (`npx expo export -p web`) with SPA rewrites in `vercel.json`!

```json
{
  "buildCommand": "npx expo export --platform web",
  "outputDirectory": "dist",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

> **Production Checklist:** Never ship Expo Go debug flags or hardcoded secret keys in `app.json` extra config — store public config cleanly via `EXPO_PUBLIC_*`!
$notes$,
    'Topic 5: EAS & Vercel Web Publishing',
    $json$[
      {"title":"Stack Navigators & Expo Production Packaging","summary":"Configure EAS build profiles and static Expo Web deployment to Vercel.","videoUrl":"https://www.youtube.com/embed/izZv6a99Roo","duration":"22m","keyTakeaways":["Configure vercel.json rewrites for Expo Web deep links","Verify web export runs cleanly without native-only crash imports"]}
    ]$json$::jsonb,
    NULL,
    35,
    'LESSON'
),
(
    'b0000000-0000-0000-0010-000000000007',
    'a0000000-0000-0000-0000-000000000010',
    'Practice Set 2: Animations, Expo Web Export & Cross-Platform Pitfalls',
    7,
    NULL,
    'Test cross-platform optimization, Expo Web builds, and FinTech ledger state before Capstone allotment.',
    'Practice Assessment 2',
    NULL,
    $json$
    {
      "title": "Cross-Platform Mobile & EAS Readiness Quiz",
      "passingScore": 60,
      "questions": [
        {"id":"m2_1","question":"Which style properties animate smoothly on the GPU without triggering expensive native layout recalculations?","options":["width and height","transform and opacity","paddingLeft and marginTop","borderWidth"],"correctIndex":1,"explanation":"transform and opacity animate cleanly on the compositor/UI thread at 60+ FPS."},
        {"id":"m2_2","question":"Which command exports a static browser-ready bundle from an Expo Router project for Vercel hosting?","options":["mvn clean package","npx expo export --platform web","docker compose up","adb logcat"],"correctIndex":1,"explanation":"expo export -p web outputs optimized static files into dist/ ready for Vercel."},
        {"id":"m2_3","question":"Why add vercel.json rewrite rules to /index.html on an Expo Router Web deployment?","options":["To speed up Gradle","So refreshing deep links like /groups/42 doesn't return 404","To enable SQLite","To install Android SDK"],"correctIndex":1,"explanation":"Client/SPA routes must fall back cleanly to index.html on static hosts."},
        {"id":"m2_4","question":"How do you guard native-only modules like Haptics from crashing when running Expo Web in browsers?","options":["Delete package.json","Check Platform.OS !== 'web' or use platform extensions (.native.ts / .web.ts)","Disable TypeScript","Wrap whole app in try/catch"],"correctIndex":1,"explanation":"Platform checks and platform-specific file extensions isolate native-only calls cleanly."},
        {"id":"m2_5","question":"What should you do when simplifying debt settlements among N group friends?","options":["Keep every pairwise raw edge","Match net creditors and net debtors greedily to minimize total settlement transfers","Drop fractional amounts","Require manual SQL edits"],"correctIndex":1,"explanation":"Greedy matching of max debtor and max creditor settles all group balances in at most N-1 transactions."}
      ]
    }$json$::jsonb,
    20,
    'MOCK_TEST'
),
(
    'b0000000-0000-0000-0010-000000000008',
    'a0000000-0000-0000-0000-000000000010',
    'FinTech Split-Ledger Algorithms & Capstone Launchpad',
    8,
    'https://www.youtube.com/embed/Z20nUdAUGmM',
    $notes$
# Debt Simplification Algorithm & Capstone Launchpad

## 1. Minimum-Transfer Debt Simplification
Compute each member's net balance (`paid - owed`), then match the largest net creditor against the largest net debtor iteratively until all balances reach `0` paise! Verify unit tests prove `sum(netBalances) === 0` invariant on odd amounts!

> **Submission Tip:** Deploy the **Expo Web interactive preview** straight to Vercel (`https://*.vercel.app`) alongside native `eas.json` & TypeScript mobile source in GitHub so Admin can test live splits immediately in the browser!
$notes$,
    'Topic 6: Mobile FinTech Launchpad',
    $json$[
      {"title":"Minimum-Transfer Settlement & Expo Web Preview","summary":"Build zero-drift integer split logic and responsive cross-platform layouts.","videoUrl":"https://www.youtube.com/embed/Z20nUdAUGmM","duration":"20m","keyTakeaways":["Verify exact paise conservation invariant","Ship live Expo Web preview on Vercel for instant inspection"]}
    ]$json$::jsonb,
    NULL,
    30,
    'LESSON'
),
(
    'b0000000-0000-0000-0010-000000000009',
    'a0000000-0000-0000-0000-000000000010',
    'Real-Time Capstone Project: FinTech Expense Split & Budget Tracker (Expo)',
    9,
    NULL,
    $notes$
# Real-Time Capstone: FinTech Expense Split & Budget Tracker (React Native + Expo)

## 1. Project Allocation Brief
Build a cross-platform **Group Expense Splitter & Personal Budget App** in **React Native + Expo Router + TypeScript**, backed by persistent storage/API state, integer-paise settlement simplification, and a live interactive **Expo Web deployment on Vercel**.

## 2. Mandatory Acceptance Criteria
- **Groups, Equal/Unequal Splits & Minimum Settlements**: Create expense groups, add expenses with payer + participants, view net balances, and compute exact minimum settlement transfers (`0` floating-point drift).
- **Expo Router Tabs & Stack Navigation**: Clean responsive mobile frame + desktop web view with group detail drill-down, category budget analytics, and search/filter.
- **Persistent Local/Cloud State & Tests**: Persist groups/expenses safely across refreshes + unit tests verifying odd-paise split rounding conservation.

## 3. Mandatory Submission Rules
| Gate | Requirement | Reward |
| --- | --- | --- |
| Public GitHub Repo | Clean Expo + TypeScript source, `eas.json`, settlement unit tests & `README.md` | Required |
| Live Vercel URL | Deployed Expo Web build (`https://*.vercel.app`) running smoothly | Required |
| Admin Approval | Reviewed via `/admin/submissions` | Unlocks **Course Completion** + **Virtual Internship** Certificates |
$notes$,
    'Capstone Project: Cross-Platform Mobile FinTech',
    $json$[
      {"title":"Expo Router App + Integer Split Ledger","summary":"Native-first layouts with cross-platform SafeArea and persistence.","duration":"60m"},
      {"title":"Expo Web Vercel Deployment","summary":"Static export + SPA rewrites live for interactive review.","duration":"60m"}
    ]$json$::jsonb,
    NULL,
    180,
    'PROJECT'
)
ON CONFLICT (id) DO UPDATE SET
    course_id = EXCLUDED.course_id,
    title = EXCLUDED.title,
    order_index = EXCLUDED.order_index,
    content_url = EXCLUDED.content_url,
    text_content = EXCLUDED.text_content,
    topic_group = EXCLUDED.topic_group,
    subtopics_json = EXCLUDED.subtopics_json,
    quiz_data = EXCLUDED.quiz_data,
    estimated_minutes = EXCLUDED.estimated_minutes,
    type = EXCLUDED.type;

-- ============================================================================
-- TRACK 11: MASTER IN QA AUTOMATION, PLAYWRIGHT & SDET ENGINEERING
-- ============================================================================
INSERT INTO course (id, title, description, price, is_published, created_at)
VALUES (
    'a0000000-0000-0000-0000-000000000011',
    'Master in QA Automation, Playwright & SDET Engineering',
    'Master Playwright with TypeScript, Auto-Waiting Locators, Page Object Model, API Contract Testing & CI Quality Gates. Build an E2E & QA Telemetry Portal.',
    99900,
    TRUE,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    price = EXCLUDED.price,
    is_published = EXCLUDED.is_published;

INSERT INTO module (id, course_id, title, order_index, content_url, text_content, topic_group, subtopics_json, quiz_data, estimated_minutes, type)
VALUES
(
    'b0000000-0000-0000-0011-000000000001',
    'a0000000-0000-0000-0000-000000000011',
    'Modern Browser Automation with Playwright & Resilient Locators',
    1,
    'https://www.youtube.com/embed/Xz6lhEzgI5I',
    $notes$
# Playwright Architecture, Auto-Waiting & User-Facing Locators

## 1. Why Playwright Replaced Brittle Selenium Waits
Selenium automation historically failed via flaky `Thread.sleep(3000)` waits and brittle Tailwind CSS/XPath selectors (`div > div:nth-child(4)`). **Playwright** communicates natively over WebSocket/CDP with Chromium, Firefox, and WebKit while enforcing built-in **actionability + auto-waiting** checks (`visible`, `stable`, `enabled`, `receives events`) before every click!

```typescript
import { test, expect } from '@playwright/test';

test('student logs in and opens course syllabus cleanly', async ({ page }) => {
  await page.goto('/courses');
  await page.getByRole('button', { name: /View Syllabus/i }).first().click();
  await expect(page.getByRole('heading', { name: /Course Syllabus/i })).toBeVisible();
});
```

## 2. Locator Priority Order (Anti-Flake Rule)

| Priority | Locator API | Stability |
| --- | --- | --- |
| 1st (Best) | `getByRole('button', { name: '...' })` | Tests accessibility + immune to CSS refactors |
| 2nd | `getByLabel(...)` / `getByPlaceholder(...)` | Clean form testing |
| 3rd | `getByTestId('checkout-submit')` | Explicit stable hook when semantics tie |
| Avoid! | Deep CSS `.flex > div:nth-child(3)` | Breaks on any UI redesign |

> **SDET Golden Rule:** NEVER use `await page.waitForTimeout(3000)` in E2E specs! Assert web-first `await expect(locator).toBeVisible()` so fast CI runs pass immediately without fixed sleep delays.
$notes$,
    'Topic 1: Playwright & Resilient Locators',
    $json$[
      {"title":"Getting Started with Playwright & VS Code Test Runner","summary":"Install Playwright, record semantic locators, and debug DOM snapshots live.","videoUrl":"https://www.youtube.com/embed/Xz6lhEzgI5I","duration":"25m","keyTakeaways":["Prefer getByRole over brittle CSS paths","Rely on web-first async expect assertions"]},
      {"title":"Playwright TypeScript Core Course","summary":"Write isolated parallel browser contexts without shared cookie bleed.","videoUrl":"https://www.youtube.com/embed/788GvvcfwTY","duration":"40m","keyTakeaways":["Each test gets a fresh BrowserContext automatically","Eliminate hardcoded sleep timeouts completely"]}
    ]$json$::jsonb,
    NULL,
    65,
    'LESSON'
),
(
    'b0000000-0000-0000-0011-000000000002',
    'a0000000-0000-0000-0000-000000000011',
    'Page Object Model (POM), Fixtures & Reusable Auth States',
    2,
    'https://www.youtube.com/embed/hpR0t4dw0iY',
    $notes$
# Scalable Suites with Page Object Model & Auth `storageState`

## 1. Clean Page Object Model (`POM`) Boundaries
Keep selectors and UI mechanics inside strongly typed Page Objects (`CoursesPage.ts`, `CheckoutModal.ts`) so tests read cleanly like business specifications — and if a button moves, update **one** Page Object instead of 40 spec files!

```typescript
import type { Page } from '@playwright/test';

export class CoursesPage {
  constructor(private readonly page: Page) {}

  async openSyllabus(trackTitle: string) {
    const card = this.page.locator('article', { hasText: trackTitle });
    await card.getByRole('button', { name: /View Syllabus/i }).click();
  }
}
```

## 2. Reusing Authenticated `storageState` Across Tests
Signing in via the UI login form on 100 separate tests wastes minutes and triggers rate limiters! Use a single Playwright `setup` project saving authenticated cookies/localStorage to `.auth/student.json`, then mount `storageState` across all spec files in 5 milliseconds!

> **Maintenance Rule:** Never put `expect(...)` business assertions everywhere inside generic navigation helpers blindly — keep page actions crisp and assertions explicit in tests or purpose-built assertion helpers!
$notes$,
    'Topic 2: POM & Fixtures Architecture',
    $json$[
      {"title":"Page Object Model (POM) in TypeScript Playwright","summary":"Decouple locators cleanly from test assertions with custom test.extend fixtures.","videoUrl":"https://www.youtube.com/embed/hpR0t4dw0iY","duration":"32m","keyTakeaways":["Use test.extend fixtures for automatic POM setup","Reuse auth storageState across suites for 5x speed"]},
      {"title":"Step-by-Step POM Design Patterns","summary":"Organize multi-page user journeys cleanly for teams.","videoUrl":"https://www.youtube.com/embed/rAec3mZFhF0","duration":"25m","keyTakeaways":["Encapsulate selectors per page/component","Keep test data builders deterministic"]}
    ]$json$::jsonb,
    NULL,
    60,
    'LESSON'
),
(
    'b0000000-0000-0000-0011-000000000003',
    'a0000000-0000-0000-0000-000000000011',
    'API Contract Testing, Network Mocking (`page.route`) & Test Pyramid',
    3,
    'https://www.youtube.com/embed/YfRazDhi9Fw',
    $notes$
# API Testing, Network Interception & Testing Pyramid Strategy

## 1. Playwright `APIRequestContext` + Deterministic Network Edge Cases
Playwright tests both UI and REST APIs! Use `request.post(...)` for blazing-fast API contract assertions (`status`, JSON schema via Zod, `403`/`409` boundary checks) AND **`page.route(...)`** to test deterministic `500`, `429`, and slow-loading skeletons in the UI without hacking backend code!

```typescript
await page.route('**/api/v1/payments/create-order', async (route) => {
  await route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({ error: 'Payment gateway temporarily offline' }),
  });
});
```

## 2. The Healthy Engineering Test Pyramid

| Layer | Target Share | Purpose |
| --- | --- | --- |
| Unit + Service Logic Tests | ~70% | Pure algorithms, edge cases, schema parsers (milliseconds) |
| API & Contract Integration | ~20% | Auth guards, status codes, DB queries, OpenAPI/Zod parity |
| E2E Browser Critical Flows | ~10% | Login -> Checkout -> Core Happy Path across real browsers |

> **SDET Anti-Pattern:** Converting your entire QA strategy into 300 slow E2E browser tests creates a 45-minute flaky CI bottleneck! Push negative validation checks down to fast Unit & API tests.
$notes$,
    'Topic 3: API Testing & Mocking Strategy',
    $json$[
      {"title":"Advanced Playwright TypeScript: API & Network Interception","summary":"Validate REST contracts directly and stub edge failure responses via page.route.","videoUrl":"https://www.youtube.com/embed/YfRazDhi9Fw","duration":"45m","keyTakeaways":["Test negative 4xx/5xx error banners via page.route","Verify API RBAC guards via fast APIRequestContext tests"]}
    ]$json$::jsonb,
    NULL,
    55,
    'LESSON'
),
(
    'b0000000-0000-0000-0011-000000000004',
    'a0000000-0000-0000-0000-000000000011',
    'Practice Set 1: Locators, POM, Auto-Waiting & API Contract Checks',
    4,
    NULL,
    'Check your Playwright locator discipline, POM architecture, and API contract testing knowledge.',
    'Practice Assessment 1',
    NULL,
    $json$
    {
      "title": "Playwright & SDET Core Check",
      "passingScore": 60,
      "questions": [
        {"id":"qa1","question":"Which Playwright locator is most resilient against Tailwind CSS class refactors while reinforcing accessibility?","options":["page.locator('div > div:nth-child(4)')","page.getByRole('button', { name: 'Submit' })","XPath //html/body/div[2]/span","window.document.querySelector"],"correctIndex":1,"explanation":"Semantic ARIA role + accessible name locators decouple tests from fragile DOM styling structure."},
        {"id":"qa2","question":"Why replace page.waitForTimeout(4000) with await expect(locator).toBeVisible()?","options":["Sleeps slow down suites linearly AND fail whenever CI runs slower than 4000ms","toBeVisible disables animations","Timeout isn't supported in TS","Because Chrome bans waits"],"correctIndex":1,"explanation":"Web-first assertions poll cleanly as fast as possible up to configurable timeouts cleanly."},
        {"id":"qa3","question":"How does Playwright storageState speed up large E2E authenticated test suites?","options":["Caches images on S3","Captures logged-in cookies/localStorage once in setup and reuses them instantly across tests","Disables JWT backend checks","Runs tests sequentially in one tab"],"correctIndex":1,"explanation":"Skipping repetitive UI logins across dozens of specs slashes suite runtime drastically."},
        {"id":"qa4","question":"Which Playwright API lets you simulate a backend 503 payment outage cleanly to verify error toast UX?","options":["page.route('**/api/...', r => r.fulfill({ status: 503 }))","page.close()","browser.clearCookies()","window.reload()"],"correctIndex":0,"explanation":"page.route intercepts browser network requests deterministically without breaking real backend servers."},
        {"id":"qa5","question":"How should Playwright assertions check REST JSON response status cleanly?","options":["Only visually screenshot DevTools","Use APIRequestContext + expect(res.status()).toBe(403) + Zod schema check","Parse HTML titles","Sleep 10 seconds"],"correctIndex":1,"explanation":"Direct API contract tests run in milliseconds with exact status & schema verification."}
      ]
    }$json$::jsonb,
    20,
    'MOCK_TEST'
),
(
    'b0000000-0000-0000-0011-000000000005',
    'a0000000-0000-0000-0000-000000000011',
    'CI/CD Quality Gates, Sharding, Trace Viewer & Flake Elimination',
    5,
    'https://www.youtube.com/embed/IUjZQC2zGfg',
    $notes$
# CI Quality Gates, Trace Viewer & Zero-Flake Engineering

## 1. Debugging CI Failures in 10 Seconds via Playwright Traces
Enable `trace: 'on-first-retry'` + `screenshot: 'only-on-failure'` inside `playwright.config.ts`! When a test fails only in headless GitHub Actions Linux, downloading `trace.zip` lets you scrub backwards millisecond-by-millisecond through DOM snapshots, network payloads, and console errors!

```typescript
import { defineConfig } from '@playwright/test';

export default defineConfig({
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 4 : undefined,
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
});
```

## 2. Sharding Huge Suites Across CI Runners
Split 200 E2E specs cleanly across 4 parallel GitHub Actions jobs (`npx playwright test --shard=1/4` .. `4/4`) and upload merged HTML + JUnit reports as workflow artifacts!

> **CI Reliability Rule:** Quarantine or root-cause flaky tests immediately (clock drift, shared mutable DB rows across parallel workers) — **never** train developers to ignore failing red CI builds by blindly clicking "Re-run"!
$notes$,
    'Topic 4: CI Sharding & Flake Control',
    $json$[
      {"title":"Scaling Page Object Suites & CI Reporting","summary":"Configure parallel sharding, trace.zip artifacts, and fail-fast PR gates.","videoUrl":"https://www.youtube.com/embed/IUjZQC2zGfg","duration":"30m","keyTakeaways":["Use trace: on-first-retry for zero-guess CI debugging","Isolate parallel test data per worker index"]}
    ]$json$::jsonb,
    NULL,
    50,
    'LESSON'
),
(
    'b0000000-0000-0000-0011-000000000006',
    'a0000000-0000-0000-0000-000000000011',
    'Visual Regression, Accessibility (axe-core) & SDET Reporting',
    6,
    'https://www.youtube.com/embed/CoREdbvtGkU',
    $notes$
# Visual Regression & Automated Accessibility Audits

## 1. Automating WCAG Accessibility Checks on Every PR
Combine `@axe-core/playwright` right inside key E2E checks to catch broken color contrast, unlabeled icon buttons, and missing modal ARIA roles automatically before production deploys!

## 2. Visual Snapshot Hygiene
Use `await expect(component).toHaveScreenshot({ maxDiffPixelRatio: 0.01 })` inside containerized Linux CI so font rendering stays pixel-consistent across macOS/Windows laptops and CI runners!

> **SDET Best Practice:** Mask dynamic timestamps and counters (`mask: [page.getByTestId('clock')]`) before screenshot diffing so time progression never breaks snapshots!
$notes$,
    'Topic 5: Accessibility & Visual QA',
    $json$[
      {"title":"JavaScript & TypeScript Automation Essentials for SDETs","summary":"Write clean async/await flows, accessibility assertions, and QA telemetry JSON parsers.","videoUrl":"https://www.youtube.com/embed/CoREdbvtGkU","duration":"35m","keyTakeaways":["Automate axe-core WCAG audits inside PR checks","Mask dynamic timestamps in screenshot baselines"]}
    ]$json$::jsonb,
    NULL,
    45,
    'LESSON'
),
(
    'b0000000-0000-0000-0011-000000000007',
    'a0000000-0000-0000-0000-000000000011',
    'Practice Set 2: Playwright Traces, Sharding & Visual/A11y Automation',
    7,
    NULL,
    'Verify CI sharding, trace diagnostics, worker data isolation, and visual regression discipline.',
    'Practice Assessment 2',
    NULL,
    $json$
    {
      "title": "CI Quality Engineering & Telemetry Quiz",
      "passingScore": 60,
      "questions": [
        {"id":"q2_1","question":"Which Playwright artifact records DOM timeline snapshots, console logs, and network waterfalls for debugging CI-only failures?","options":["package-lock.json","trace.zip (trace: 'on-first-retry')","gitignore","favicon.ico"],"correctIndex":1,"explanation":"Playwright Trace Viewer replays full interactive DOM & network state offline."},
        {"id":"q2_2","question":"What causes parallel Playwright tests using workers: 4 to fail intermittently on shared staging accounts?","options":["Too many CSS rules","Shared mutable user/record state colliding across parallel workers","HTTPS certificates","Fast CPU clocks"],"correctIndex":1,"explanation":"Seed isolated test accounts or unique entities per test worker."},
        {"id":"q2_3","question":"How does GitHub Actions split 120 Playwright specs cleanly across 4 parallel VMs?","options":["Copy files manually","Pass --shard=1/4 through --shard=4/4 in matrix jobs","Run sequentially","Disable assertions"],"correctIndex":1,"explanation":"Playwright built-in sharding partitions test files deterministically across CI nodes."},
        {"id":"q2_4","question":"Why mask live timestamps/clocks when asserting visual regression screenshots?","options":["To shrink PNG files","So changing wall-clock text doesn't trigger false visual diff failures","Required by React 19","To bypass CORS"],"correctIndex":1,"explanation":"Masking volatile elements keeps visual baselines focused on real layout regressions."},
        {"id":"q2_5","question":"Which tool integrates with Playwright to catch WCAG color contrast and missing button aria-label defects automatically?","options":["nodemon","@axe-core/playwright","pg_dump","ffmpeg"],"correctIndex":1,"explanation":"axe-core runs standardized accessibility rule checks against live rendered DOM."}
      ]
    }$json$::jsonb,
    20,
    'MOCK_TEST'
),
(
    'b0000000-0000-0000-0011-000000000008',
    'a0000000-0000-0000-0000-000000000011',
    'QA Telemetry Dashboards & SDET Capstone Launchpad',
    8,
    'https://www.youtube.com/embed/788GvvcfwTY',
    $notes$
# Live QA Telemetry Dashboards & Capstone Launchpad

## 1. Presenting Test Quality Visually
Upload your full Playwright POM E2E + API suite + GitHub Actions workflow in GitHub, and deploy an interactive **Live QA Test Telemetry & Run Report Portal on Vercel** (parsing real Playwright JSON run reports, pass/flake trends, suite durations, API contract coverage matrix, and interactive demo app under test)!
$notes$,
    'Topic 6: QA Reporting & Launchpad',
    $json$[
      {"title":"Complete Playwright Framework & HTML/JSON Reporting","summary":"Export JSON test run summaries and visualize QA health metrics cleanly.","videoUrl":"https://www.youtube.com/embed/788GvvcfwTY","duration":"25m","keyTakeaways":["Use Playwright JSON reporter for CI dashboards","Track flake rate and P95 suite runtime cleanly"]}
    ]$json$::jsonb,
    NULL,
    30,
    'LESSON'
),
(
    'b0000000-0000-0000-0011-000000000009',
    'a0000000-0000-0000-0000-000000000011',
    'Real-Time Capstone Project: Automated E2E Test Suite & Live QA Telemetry Portal',
    9,
    NULL,
    $notes$
# Real-Time Capstone: Automated E2E Test Suite & Live QA Telemetry Portal

## 1. Project Allocation Brief
Build a production **Playwright + TypeScript SDET Automation Framework** (UI + POM + API Contracts + CI Workflow) paired with a live **QA Test Execution & Coverage Telemetry Portal** deployed on Vercel.

## 2. Mandatory Acceptance Criteria
- **Playwright POM + API Suite (`/tests`)**: Page Object classes, semantic `getByRole` locators, auth `storageState` setup, negative `page.route` error-handling tests, and CI `.github/workflows/qa.yml` with trace uploads on failure.
- **Interactive QA Telemetry Portal on Vercel**: Displays suite pass/fail breakdown, module duration charts, test-case explorer with failure traces/assertions, and filterable release readiness status (`GO` / `NO-GO`).
- **Accessibility Check Integration**: Includes `@axe-core/playwright` check in spec suite.

## 3. Mandatory Submission Rules
| Gate | Requirement | Reward |
| --- | --- | --- |
| Public GitHub Repo | Playwright TS framework, POM classes, CI workflow & `README.md` | Required |
| Live Vercel URL | Interactive QA Telemetry & Playwright Report App (`https://*.vercel.app`) | Required |
| Admin Approval | Reviewed via `/admin/submissions` | Unlocks **Course Completion** + **Virtual Internship** Certificates |
$notes$,
    'Capstone Project: Playwright SDET Platform',
    $json$[
      {"title":"Playwright POM + API + A11y Test Suite","summary":"Zero-sleep TypeScript E2E & network stubbing framework.","duration":"60m"},
      {"title":"QA Telemetry & Run Explorer on Vercel","summary":"Interactive suite metrics dashboard & release gate overview.","duration":"60m"}
    ]$json$::jsonb,
    NULL,
    180,
    'PROJECT'
)
ON CONFLICT (id) DO UPDATE SET
    course_id = EXCLUDED.course_id,
    title = EXCLUDED.title,
    order_index = EXCLUDED.order_index,
    content_url = EXCLUDED.content_url,
    text_content = EXCLUDED.text_content,
    topic_group = EXCLUDED.topic_group,
    subtopics_json = EXCLUDED.subtopics_json,
    quiz_data = EXCLUDED.quiz_data,
    estimated_minutes = EXCLUDED.estimated_minutes,
    type = EXCLUDED.type;

-- ============================================================================
-- TRACK 12: MASTER IN GOLANG, GRPC & HIGH-CONCURRENCY MICROSERVICES
-- ============================================================================
INSERT INTO course (id, title, description, price, is_published, created_at)
VALUES (
    'a0000000-0000-0000-0000-000000000012',
    'Master in Golang, gRPC & High-Concurrency Microservices',
    'Master Idiomatic Go, Goroutines, Channels & Worker Pools, Context cancellation, gRPC/Protobuf services, and Postgres pgx. Build a Distributed Job Queue Monitor.',
    99900,
    TRUE,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    price = EXCLUDED.price,
    is_published = EXCLUDED.is_published;

INSERT INTO module (id, course_id, title, order_index, content_url, text_content, topic_group, subtopics_json, quiz_data, estimated_minutes, type)
VALUES
(
    'b0000000-0000-0000-0012-000000000001',
    'a0000000-0000-0000-0000-000000000012',
    'Idiomatic Go Foundations, Structs, Interfaces & Error Wrapping',
    1,
    'https://www.youtube.com/embed/yyUHQIec83I',
    $notes$
# Idiomatic Go: Explicit Errors, Small Interfaces & Zero Magic

## 1. Go Design Philosophy: Clarity Over Cleverness
Go compiles into a single static native binary in seconds with tiny memory footprints (~15 MB containers) and zero exception control-flow surprises:
- **Implicit Interfaces**: Types satisfy interfaces automatically without `implements` boilerplate — keep interfaces tiny (1–2 methods, defined on the *consumer* side!).
- **Explicit Error Wrapping**: Always wrap domain context cleanly via `fmt.Errorf("debit account %s: %w", id, err)` and inspect sentinel errors using `errors.Is` / `errors.As`!

```go
package ledger

import (
    "errors"
    "fmt"
)

var ErrInsufficientFunds = errors.New("insufficient balance")

type DebitService interface {
    Debit(accountID string, amountPaise int64) error
}

func ProcessTransfer(svc DebitService, from string, amount int64) error {
    if err := svc.Debit(from, amount); err != nil {
        return fmt.Errorf("transfer failed for %s: %w", from, err)
    }
    return nil
}
```

> **Go Rule of Thumb:** Don't pass `nil` interfaces holding typed nil pointers (`var p *MyErr = nil`) when returning `error` — return untyped `nil` directly!
$notes$,
    'Topic 1: Idiomatic Go Engineering',
    $json$[
      {"title":"Golang Complete Crash Course (Types, Structs, Interfaces)","summary":"Master Go packages, value vs pointer receivers, slices, and explicit errors.","videoUrl":"https://www.youtube.com/embed/yyUHQIec83I","duration":"45m","keyTakeaways":["Keep interfaces small and consumer-defined","Wrap errors with %w and inspect with errors.Is"]},
      {"title":"Go Language Core Mechanics","summary":"Understand slice capacity backing arrays, defer cleanup, and zero-value safety.","videoUrl":"https://www.youtube.com/embed/C8LgvuEBraI","duration":"15m","keyTakeaways":["Avoid slice aliasing bugs with copy/full-slice expressions","Always handle or wrap returned errors explicitly"]}
    ]$json$::jsonb,
    NULL,
    60,
    'LESSON'
),
(
    'b0000000-0000-0000-0012-000000000002',
    'a0000000-0000-0000-0000-000000000012',
    'Goroutines, Channels, Worker Pools & `context.Context` Cancellation',
    2,
    'https://www.youtube.com/embed/B9uR2gLM80E',
    $notes$
# High-Concurrency Go: Goroutines, Channels & Worker Pools

## 1. Bounded Worker Pools Instead of Unbounded `go fn()`
Goroutines start at just **2 KB stack** and scale effortlessly to tens of thousands — yet spawning unbounded `go process(req)` per queue message exhausts downstream DB connections and RAM! Use a bounded **Worker Pool** wired to **`context.Context`** cancellation so every goroutine exits cleanly on shutdown (zero goroutine leaks!).

```go
func StartWorkerPool(ctx context.Context, workers int, jobs <-chan Job, wg *sync.WaitGroup) {
    for i := 0; i < workers; i++ {
        wg.Add(1)
        go func(workerID int) {
            defer wg.Done()
            for {
                select {
                case <-ctx.Done():
                    return
                case job, ok := <-jobs:
                    if !ok {
                        return
                    }
                    executeSafely(ctx, workerID, job)
                }
            }
        }(i)
    }
}
```

## 2. Channels vs Mutex (`sync.Mutex`)

| Primitive | Best Fit |
| --- | --- |
| Channels (`chan`) | Passing task ownership, pipelines, worker queues, cancellation fan-out (`select`) |
| `sync.Mutex` / `sync.RWMutex` | Guarding in-memory counters, caches, maps cleanly with short critical sections |
| `errgroup.Group` | Fan-out concurrent RPC calls where first error cancels sibling contexts automatically |

> **Go Concurrency Pitfall:** Always pass `go test -race ./...` in CI! Never capture changing loop variables incorrectly or mutate shared maps concurrently without a mutex or `sync.Map`.
$notes$,
    'Topic 2: Go Concurrency & Worker Pools',
    $json$[
      {"title":"Go Concurrency Explained: Goroutines & Channels","summary":"Build deadlock-free pipelines, select multiplexers, and context cancellation.","videoUrl":"https://www.youtube.com/embed/B9uR2gLM80E","duration":"28m","keyTakeaways":["Always pass context.Context as the first parameter","Bound concurrency with fixed worker pools and WaitGroups"]},
      {"title":"Deep Dive into Concurrent Go Patterns","summary":"Compare channels, sync.Mutex, errgroup, and race detector workflows.","videoUrl":"https://www.youtube.com/embed/YS4e4q9oBaU","duration":"40m","keyTakeaways":["Run go test -race on every concurrency PR","Never spawn goroutines without an exit condition"]}
    ]$json$::jsonb,
    NULL,
    70,
    'LESSON'
),
(
    'b0000000-0000-0000-0012-000000000003',
    'a0000000-0000-0000-0000-000000000012',
    'gRPC, Protocol Buffers (`proto3`) & Streaming Microservices',
    3,
    'https://www.youtube.com/embed/mPESsBfUKkc',
    $notes$
# gRPC & Protocol Buffers (`proto3`) in Production

## 1. Why High-Throughput Internal Services Prefer gRPC Over JSON/REST
While external browsers consume REST JSON cleanly, internal service-to-service hops run up to 5–10x more efficiently on **gRPC + HTTP/2 + Protobuf**:
- **Binary Wire Efficiency**: Compact strongly typed binary serialization generated from a single `.proto` contract (`protoc`).
- **HTTP/2 Multiplexing + Bidirectional Streaming**: Share one persistent TCP connection across thousands of concurrent RPCs with built-in deadline propagation!

```protobuf
syntax = "proto3";
package jobs.v1;

service JobQueueService {
  rpc EnqueueJob (EnqueueRequest) returns (EnqueueResponse);
  rpc StreamWorkerStats (StatsRequest) returns (stream WorkerHeartbeat);
}

message EnqueueRequest {
  string job_type = 1;
  bytes payload = 2;
  int32 max_retries = 3;
}

message EnqueueResponse {
  string job_id = 1;
  string status = 2;
}

message StatsRequest {}

message WorkerHeartbeat {
  string worker_id = 1;
  int64 processed_count = 2;
}
```

> **Protobuf Golden Rule:** **Never reuse or renumber existing Protobuf field tags (`= 1`, `= 2`)** once services ship to production — mark retired fields `reserved` so rolling upgrades stay backward-compatible!
$notes$,
    'Topic 3: gRPC & Protobuf Contracts',
    $json$[
      {"title":"gRPC with Golang Complete Tutorial","summary":"Define .proto schemas, compile stubs, and implement unary & streaming RPC servers.","videoUrl":"https://www.youtube.com/embed/mPESsBfUKkc","duration":"38m","keyTakeaways":["Propagate gRPC deadlines via context.WithTimeout","Reserve retired protobuf field numbers strictly"]}
    ]$json$::jsonb,
    NULL,
    55,
    'LESSON'
),
(
    'b0000000-0000-0000-0012-000000000004',
    'a0000000-0000-0000-0000-000000000012',
    'Practice Set 1: Idiomatic Go, Concurrency Leaks & gRPC Contracts',
    4,
    NULL,
    'Assess your Go concurrency safety, context propagation, error wrapping, and Protobuf discipline.',
    'Practice Assessment 1',
    NULL,
    $json$
    {
      "title": "Golang Concurrency & gRPC Check",
      "passingScore": 60,
      "questions": [
        {"id":"go1","question":"Which Go flag detects unsynchronized concurrent map/variable mutations automatically during unit tests?","options":["go test -fast","go test -race ./...","go build -tiny","gofmt -w"],"correctIndex":1,"explanation":"Go's built-in race detector catches data races dynamically at runtime during tests."},
        {"id":"go2","question":"Why MUST every goroutine reading from channels or waiting on I/O select on <-ctx.Done()?","options":["Required for syntax","Prevents silent goroutine leaks when clients disconnect or servers shut down cleanly","Speeds up JSON parsing","Compresses structs"],"correctIndex":1,"explanation":"Without listening to ctx.Done(), blocked goroutines sit alive in memory forever after request cancellation."},
        {"id":"go3","question":"What rule applies when deleting an obsolete field from a production .proto message?","options":["Reuse its tag number immediately to save integers","Mark the field number as reserved and never reuse that tag number","Delete the whole service","Switch to XML"],"correctIndex":1,"explanation":"Reusing field numbers corrupts decoding between older and newer rolling-deployed clients/servers."},
        {"id":"go4","question":"Which fmt.Errorf verb wraps an underlying error cleanly so callers can still check errors.Is(err, target)?","options":["%s","%v","%w","%d"],"correctIndex":2,"explanation":"%w preserves the wrapped error chain for errors.Is and errors.As inspection."},
        {"id":"go5","question":"Why use a bounded Worker Pool instead of spawning an unbounded goroutine per Kafka message?","options":["Goroutines use 50 MB RAM each","Unbounded concurrency overwhelms downstream DB pools and causes OOM/tail latency spikes","Go forbids > 10 goroutines","Channels stop working"],"correctIndex":1,"explanation":"Worker pools enforce backpressure aligned to DB and CPU capacity."}
      ]
    }$json$::jsonb,
    20,
    'MOCK_TEST'
),
(
    'b0000000-0000-0000-0012-000000000005',
    'a0000000-0000-0000-0000-000000000012',
    'High-Speed PostgreSQL with `pgx`, HTTP Gateways & Graceful Shutdown',
    5,
    'https://www.youtube.com/embed/jFfo23yIWac',
    $notes$
# Production Go APIs: `pgxpool`, Timeouts & Graceful Shutdown

## 1. Never Leave `http.Server` or `signal.NotifyContext` Unconfigured
Go's default `http.Get` has **no timeout at all** (hangs forever if an upstream drops packets!), and naive `http.ListenAndServe` kills in-flight database transactions during Kubernetes rollouts!
- Always configure `ReadTimeout`, `WriteTimeout`, and `IdleTimeout` on `http.Server`.
- Listen to `SIGTERM`/`SIGINT` via `signal.NotifyContext`, call `srv.Shutdown(shutdownCtx)` to drain live HTTP/gRPC requests cleanly, **then** drain worker queues and close `pgxpool`!

## 2. Production `pgx/v5` Claiming Jobs Safely (`FOR UPDATE SKIP LOCKED`)

```sql
-- Atomically claim next pending job across multiple concurrent Go worker nodes with zero duplicate execution!
UPDATE background_jobs
SET status = 'RUNNING', locked_at = NOW()
WHERE id = (
    SELECT id FROM background_jobs
    WHERE status = 'PENDING' AND run_at <= NOW()
    ORDER BY priority DESC, created_at ASC
    FOR UPDATE SKIP LOCKED
    LIMIT 1
)
RETURNING id, job_type, payload;
```

> **Production Magic (`SKIP LOCKED`):** `FOR UPDATE SKIP LOCKED` turns PostgreSQL into a rock-solid zero-duplicate distributed job queue across 10 concurrent Go worker pods without needing complex distributed lock managers!
$notes$,
    'Topic 4: Postgres pgx & Graceful Shutdown',
    $json$[
      {"title":"Building Production Go Backend Services","summary":"Build HTTP/JSON gateways, pgxpool persistence, and clean graceful shutdown hooks.","videoUrl":"https://www.youtube.com/embed/jFfo23yIWac","duration":"45m","keyTakeaways":["Always configure ReadTimeout/WriteTimeout on http.Server","Use FOR UPDATE SKIP LOCKED for multi-worker job claiming"]}
    ]$json$::jsonb,
    NULL,
    55,
    'LESSON'
),
(
    'b0000000-0000-0000-0012-000000000006',
    'a0000000-0000-0000-0000-000000000012',
    'Prometheus Telemetry, `pprof` Profiling & Scratch/Distroless Containers',
    6,
    'https://www.youtube.com/embed/etSN4X_fCnM',
    $notes$
# Profiling Go Services (`pprof`) & 15 MB Distroless Containers

## 1. Diagnosing Goroutine Leaks & Heap Spikes with `pprof`
Mount Go's standard `net/http/pprof` strictly on an **internal admin port** (`127.0.0.1:6060`) — never expose `/debug/pprof` on public internet routes! Inspect CPU flamegraphs and live goroutine stacks instantaneously via `go tool pprof`!

## 2. Ultra-Tiny Production Container (`CGO_ENABLED=0`)
Compiling Go statically with `CGO_ENABLED=0 GOOS=linux` produces a standalone binary runnable on `gcr.io/distroless/static-debian12:nonroot` (~18 MB total image size, near-zero CVE footprint!).

> **Container Rule:** Include CA certificates cleanly (`distroless/static` includes them!) so outbound TLS webhooks never fail with `x509: certificate signed by unknown authority`.
$notes$,
    'Topic 5: Profiling & Minimal Containers',
    $json$[
      {"title":"Modular Go Services, Testing & Deployment Readiness","summary":"Benchmark allocations, guard internal pprof routes, and build distroless images.","videoUrl":"https://www.youtube.com/embed/etSN4X_fCnM","duration":"25m","keyTakeaways":["Bind pprof strictly to localhost/internal admin port","Build static CGO_ENABLED=0 distroless containers (~18 MB)"]}
    ]$json$::jsonb,
    NULL,
    40,
    'LESSON'
),
(
    'b0000000-0000-0000-0012-000000000007',
    'a0000000-0000-0000-0000-000000000012',
    'Practice Set 2: `SKIP LOCKED` Queues, Shutdown Draining & Profiling',
    7,
    NULL,
    'Test distributed job queue safety, graceful shutdown ordering, and container security before Capstone allotment.',
    'Practice Assessment 2',
    NULL,
    $json$
    {
      "title": "High-Concurrency Systems & Reliability Quiz",
      "passingScore": 60,
      "questions": [
        {"id":"g2_1","question":"Which PostgreSQL clause lets 10 concurrent Go worker pods pick distinct pending jobs cleanly without waiting on locked rows?","options":["LOCK TABLE","FOR UPDATE SKIP LOCKED","SELECT DISTINCT","ORDER BY RANDOM()"],"correctIndex":1,"explanation":"SKIP LOCKED skips rows already locked by sibling worker transactions, preventing head-of-line blocking."},
        {"id":"g2_2","question":"What happens if a Go microservice uses http.DefaultClient directly in production without setting a Timeout?","options":["Defaults to 500ms","Requests with stalled TCP peers can hang indefinitely without timing out","Throws compile error","Disables TLS"],"correctIndex":1,"explanation":"Always instantiate &http.Client{Timeout: 10 * time.Second} or pass bounded contexts."},
        {"id":"g2_3","question":"Why NEVER expose /debug/pprof/ publicly on internet-facing API ports?","options":["Breaks JSON","Pprof exposes heap/memory symbols, runtime profiles, and enables CPU profiling DoS attacks","Only works on Windows","Slows CSS"],"correctIndex":1,"explanation":"Keep diagnostic pprof handlers isolated on localhost or private internal admin ports."},
        {"id":"g2_4","question":"What is the clean graceful shutdown order when Kubernetes sends SIGTERM?","options":["Close DB first -> kill HTTP requests","Stop accepting new traffic & drain srv.Shutdown() -> drain worker WaitGroup -> close pgxpool","kill -9 immediately","Sleep 1ms and exit"],"correctIndex":1,"explanation":"In-flight requests and active workers need healthy DB connections until they finish draining."},
        {"id":"g2_5","question":"Which Go build setting produces a self-contained static binary ideal for ~18 MB Distroless Docker images?","options":["CGO_ENABLED=0","DEBUG=true","GOARCH=wasm","NODE_ENV=dev"],"correctIndex":0,"explanation":"Disabling cgo avoids runtime glibc dynamic linking dependencies."}
      ]
    }$json$::jsonb,
    20,
    'MOCK_TEST'
),
(
    'b0000000-0000-0000-0012-000000000008',
    'a0000000-0000-0000-0000-000000000012',
    'Distributed Worker Architecture & Capstone Launchpad',
    8,
    'https://www.youtube.com/embed/B9uR2gLM80E',
    $notes$
# Distributed Job Queue Architecture & Capstone Launchpad

## 1. Pairing Your Go Engine With a Live Telemetry Frontend
Package your **Golang Concurrency Engine + gRPC `.proto` definitions + Retry/Dead-Letter Queue (DLQ) worker pool** cleanly with `-race` tests in GitHub, paired with a live **Worker Telemetry & Job Queue Control Dashboard on Vercel** (enqueuing simulated jobs, triggering retries/failures, watching live worker concurrency slots, and viewing DLQ metrics)!
$notes$,
    'Topic 6: Distributed Go Launchpad',
    $json$[
      {"title":"Architecting Worker Pools, Retries & DLQ Telemetry","summary":"Design exponential retry backoff, dead-letter queues, and live observability.","videoUrl":"https://www.youtube.com/embed/B9uR2gLM80E","duration":"20m","keyTakeaways":["Route repeated failures cleanly to a Dead-Letter Queue","Test all queue state transitions with go test -race"]}
    ]$json$::jsonb,
    NULL,
    30,
    'LESSON'
),
(
    'b0000000-0000-0000-0012-000000000009',
    'a0000000-0000-0000-0000-000000000012',
    'Real-Time Capstone Project: Distributed Job Queue & Live Worker Telemetry Monitor',
    9,
    NULL,
    $notes$
# Real-Time Capstone: Distributed Job Queue & Live Worker Telemetry Monitor

## 1. Project Allocation Brief
Engineer a **Go Concurrent Background Job Engine & gRPC Microservice** (Worker Pool, `context.Context` cancellation, Exponential Retry + Dead-Letter Queue, Distroless Dockerfile, and `-race` tests) paired with a live **Worker Queue Monitor UI** deployed on Vercel.

## 2. Mandatory Acceptance Criteria
- **Go Worker Engine & gRPC Contract (`/backend` + `/proto`)**: Typed `.proto` job service definition, bounded worker pool with clean `SIGTERM` graceful shutdown, retry backoff + DLQ transitions, and passing `go test -race ./...`.
- **Interactive Queue & Worker Monitor on Vercel**: Live control console showing worker utilization slots, pending/running/completed/DLQ job states, batch job submission trigger, and failure/retry simulation.
- **Container & Deployment Docs**: Non-root `CGO_ENABLED=0` multi-stage Dockerfile + `README.md` architecture notes.

## 3. Mandatory Submission Rules
| Gate | Requirement | Reward |
| --- | --- | --- |
| Public GitHub Repo | Clean Go backend, `.proto` contracts, `-race` unit tests, Dockerfile & `README.md` | Required |
| Live Vercel URL | Live Worker Telemetry Monitor (`https://*.vercel.app`) working cleanly | Required |
| Admin Approval | Reviewed via `/admin/submissions` | Unlocks **Course Completion** + **Virtual Internship** Certificates |
$notes$,
    'Capstone Project: Distributed Go Engine',
    $json$[
      {"title":"Go Worker Pool, gRPC Proto & -race Test Suite","summary":"Bounded concurrent execution, exponential retry, DLQ, and graceful drain.","duration":"60m"},
      {"title":"Live Worker Monitor UI on Vercel","summary":"Interactive job queue telemetry dashboard for live review.","duration":"60m"}
    ]$json$::jsonb,
    NULL,
    180,
    'PROJECT'
)
ON CONFLICT (id) DO UPDATE SET
    course_id = EXCLUDED.course_id,
    title = EXCLUDED.title,
    order_index = EXCLUDED.order_index,
    content_url = EXCLUDED.content_url,
    text_content = EXCLUDED.text_content,
    topic_group = EXCLUDED.topic_group,
    subtopics_json = EXCLUDED.subtopics_json,
    quiz_data = EXCLUDED.quiz_data,
    estimated_minutes = EXCLUDED.estimated_minutes,
    type = EXCLUDED.type;
