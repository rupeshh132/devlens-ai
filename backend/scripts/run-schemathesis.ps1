param(
    [string]$BaseUrl = "http://localhost:8081",
    [string]$JdbcUrl = "jdbc:postgresql://localhost:5433/devlens_test"
)

$ErrorActionPreference = "Stop"

if ($env:SPRING_PROFILES_ACTIVE -match "(^|,)prod(,|$)") {
    Write-Error "ABORTED: SPRING_PROFILES_ACTIVE contains 'prod'."
    exit 1
}

if ($JdbcUrl -notmatch "^jdbc:") {
    Write-Error "ABORTED: JdbcUrl '$JdbcUrl' must start with jdbc:"
    exit 1
}
$stripped = $JdbcUrl.Substring(5)
$parsed = [System.Uri]$stripped
if (-not $parsed.Authority -or $parsed.Authority.Contains(",")) {
    Write-Error "ABORTED: Multi-host or empty JDBC authority is forbidden: '$JdbcUrl'."
    exit 1
}
if ($parsed.Query) {
    foreach ($pair in $parsed.Query.TrimStart("?").Split("&")) {
        $k = ($pair.Split("=", 2)[0]).Trim().ToLowerInvariant()
        if ($k -eq "host") {
            Write-Error "ABORTED: Query parameter host override is forbidden: '$JdbcUrl'."
            exit 1
        }
    }
}
if (($parsed.Scheme -ne "postgresql") -or ($parsed.Host -notin @("localhost", "127.0.0.1")) -or ($parsed.Port -ne 5433)) {
    Write-Error "ABORTED: JdbcUrl '$JdbcUrl' must target postgresql://localhost:5433 or 127.0.0.1:5433."
    exit 1
}

# Clear live provider and shared DB env vars
$varsToClear = @(
    "DB_URL", "DATABASE_URL", "DB_USERNAME", "DB_PASSWORD",
    "SUPABASE_URL", "SUPABASE_KEY", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_ANON_KEY",
    "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET",
    "GROQ_API_KEY", "RESEND_API_KEY", "GEMINI_API_KEY"
)
foreach ($v in $varsToClear) {
    Remove-Item "Env:$v" -ErrorAction SilentlyContinue
}

$exclusionsFile = Join-Path $PSScriptRoot "schemathesis-exclusions.txt"
$excludeArgs = @()
if (Test-Path $exclusionsFile) {
    Get-Content $exclusionsFile | Where-Object { $_ -and -not $_.StartsWith("#") } | ForEach-Object {
        $excludeArgs += "--exclude-path"
        $excludeArgs += $_.Trim()
    }
}

Write-Host "=== Phase 3 Schemathesis Runner (Plan/Template — NOT auto-executed) ==="
Write-Host "Pass 1 (fuzz profile defaults: rate-limit enforce=false, turnstile=false, springdoc=true):"
Write-Host "  Start backend: .\mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=fuzz -Dspring-boot.run.arguments='--spring.datasource.url=$JdbcUrl'"
Write-Host "  Seeded users (FuzzTestPassword!123): fuzz-user@preplens.local, fuzz-student@preplens.local, fuzz-admin@preplens.local"
Write-Host "  Run per role (including /api/v1/users/** and admin endpoints):"
Write-Host "    schemathesis run '$BaseUrl/api-docs' --checks all $($excludeArgs -join ' ')"
Write-Host "    schemathesis run '$BaseUrl/api-docs' --checks all -H 'Authorization: Bearer <USER_TOKEN>' $($excludeArgs -join ' ')"
Write-Host "    schemathesis run '$BaseUrl/api-docs' --checks all -H 'Authorization: Bearer <LEARN_USER_TOKEN>' $($excludeArgs -join ' ')"
Write-Host "    schemathesis run '$BaseUrl/api-docs' --checks all -H 'Authorization: Bearer <ADMIN_TOKEN>' $($excludeArgs -join ' ')"
Write-Host ""
Write-Host "Pass 2 (separate limiter verification pass with RATE_LIMIT_ENFORCE=true — rate-limited routes ONLY):"
Write-Host "  (Run 'schemathesis run --help' after installing schemathesis to confirm --include-path / --exclude-path flags for your installed version)"
Write-Host "  Restart backend with RATE_LIMIT_ENFORCE=true (still @Profile('fuzz') + $JdbcUrl) and run only against verified rate-limited endpoints:"
Write-Host "    schemathesis run '$BaseUrl/api-docs' --include-path '/api/v1/auth/login' --include-path '/api/v1/learn/auth/login' --include-path '/api/v1/learn/pyq' --include-path '/api/v1/learn/content/chapters/{chapterId}/notes-pdf' --hypothesis-max-examples=40"
