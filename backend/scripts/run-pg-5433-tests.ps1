param(
    [string]$JdbcUrl = "jdbc:postgresql://localhost:5433/devlens_test",
    [string]$DbUsername = "postgres",
    [string]$DbPassword = "local_test_password",
    [string]$TestFilter = ""
)

$ErrorActionPreference = "Stop"

if ($env:SPRING_PROFILES_ACTIVE -match "(^|,)prod(,|$)") {
    Write-Error "ABORTED: SPRING_PROFILES_ACTIVE contains 'prod'."
    exit 1
}

# Safety guard: strip jdbc:, reject multi-host and ?host= overrides, require localhost/127.0.0.1:5433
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

# Unset live provider & shared DB environment variables in this shell
$varsToClear = @(
    "DB_URL", "DATABASE_URL", "DB_USERNAME", "DB_PASSWORD",
    "SUPABASE_URL", "SUPABASE_KEY", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_ANON_KEY",
    "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET",
    "GROQ_API_KEY", "RESEND_API_KEY", "GEMINI_API_KEY"
)
foreach ($v in $varsToClear) {
    Remove-Item "Env:$v" -ErrorAction SilentlyContinue
}

$backendDir = Split-Path -Parent $PSScriptRoot
Push-Location $backendDir
try {
    # Inherited by Surefire forked test JVMs and overrides application-test.yml H2 settings
    $env:SPRING_PROFILES_ACTIVE = "test"
    $env:SPRING_DATASOURCE_URL = $JdbcUrl
    $env:SPRING_DATASOURCE_USERNAME = $DbUsername
    $env:SPRING_DATASOURCE_PASSWORD = $DbPassword
    $env:SPRING_DATASOURCE_DRIVER_CLASS_NAME = "org.postgresql.Driver"
    $env:SPRING_JPA_DATABASE_PLATFORM = "org.hibernate.dialect.PostgreSQLDialect"
    $env:SPRING_JPA_HIBERNATE_DDL_AUTO = "validate"
    $env:SPRING_FLYWAY_ENABLED = "true"

    Write-Host "Running backend tests against local PostgreSQL: $JdbcUrl (ddl-auto=validate)..."
    $mvnArgs = @("test")
    if ($TestFilter) {
        $mvnArgs += "-Dtest=$TestFilter"
    }
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    $output = & .\mvnw.cmd @mvnArgs 2>&1
    $exitCode = $LASTEXITCODE
    $ErrorActionPreference = $prevEap

    $output | ForEach-Object { Write-Host $_ }

    $joined = ($output | Out-String)
    if ($joined -match "Skipped:\s*([1-9]\d*)") {
        Write-Error "FAILED: Tests had Skipped > 0 ($($Matches[1]) skipped)."
        exit 1
    }

    if ($exitCode -ne 0) {
        Write-Error "FAILED: Maven test exited with code $exitCode."
        exit $exitCode
    }

    Write-Host "SUCCESS: All tests passed with 0 skipped against $JdbcUrl."
} finally {
    Pop-Location
}
