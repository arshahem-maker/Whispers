# Whispers Architecture

## System Overview

Whispers is a humanitarian intake and evidence management system built on:

- **Frontend**: React with TanStack Router
- **Backend**: Cloudflare Workers (edge runtime)
- **Database**: Neon (PostgreSQL, serverless, eu-central-1)
- **Authentication**: Neon Auth with OAuth (Google)
- **Storage**: Neon Object Storage (private photos)

## Key Components

### 1. Live Intake Gate (Two-Factor)

Live intake is controlled by two independent gates:

```
Server-side flag (WHISPERS_LIVE_INTAKE_ENABLED)
              ↓
         Both must be true
              ↓
Database gate (whispers_release.live_intake)
```

This ensures an operator cannot accidentally enable intake by simply setting an environment variable — the database must be explicitly updated as well.

**See**: `src/integrations/neon/live-intake.server.ts`

### 2. Database Connection Pool

Connection management with retry logic:

```
postgres(DATABASE_URL, {
  max: 3,               // Connection pool size
  connect_timeout: 5,   // 5 second timeout
  prepare: false        // Avoid protocol-level prepare incompatibility
})
```

The Worker backend uses the runtime database URL when configured and falls back
to the platform URL. Error recovery behavior is described in the implementation.

**See**: `src/integrations/neon/database.server.ts`

### 3. Report Submission & Private Codes

Reports use private codes (160-bit CSPRNG) for access control:

```
1. User submits report (fictional or real intake)
2. 160-bit private code generated client-side (CSPRNG)
3. SHA-256 hash stored in database (never the code itself)
4. Code displayed to user (displayed once, never transmitted)
5. User retrieves report with private code hash
```

**See**:
- `src/lib/whispers/store.ts` (fictional demo)
- `src/lib/whispers/neon-citizen.server.ts` (real intake)

### 4. Retention Policy Enforcement

Three retention lifecycle stages:

```
Active (30 days)
  ├─ Can extend once (up to 30 more days)
  └─ Can request removal

Removal Requested (stays in DB)
  └─ All text replaced with removal marker
  └─ Audit entry recorded
  └─ No modifications allowed

Deleted (12 months after removal)
  └─ Row permanently deleted from DB
  └─ Audit logs expire after 24 months
```

**See**: `drizzle/neon/0015-0017` (migrations)

### 5. Error Handling & Monitoring

Application errors use:

1. **Error logging**: structured console lines only; no error tracker is installed
2. **Retry logic** with exponential backoff
3. **Environment validation** at startup
4. **Fire-and-forget** promise error handling in React components

**See**:
- `src/integrations/neon/error-logging.server.ts`
- `src/server/env-validation.server.ts`

### 6. Deployment Safety

Production deployment requires:

1. **Pre-deploy health checks** (git status, typecheck, env vars)
2. **Explicit acknowledgment** (`WHISPERS_PRODUCTION_DEPLOY_ACK`)
3. **Rollback automation** (available via `scripts/rollback-intake.mjs`)

**See**: `scripts/guard-production-deploy.mjs`

## Data Flow

### Fictional Demo Submission

```
User fills form
     ↓
Client generates private code (CSPRNG)
     ↓
Server function in src/lib/whispers/pilot.functions.ts, forwarded to the backend /submit route
     ↓
Server stores report with SHA-256(code) hash
     ↓
Server returns private code to user (displayed once)
     ↓
User can retrieve report by hashing private code
```

### Real Intake Submission

```
Gate 1: Server flag (WHISPERS_LIVE_INTAKE_ENABLED = "true")
     ↓
Gate 2: Database gate (SELECT live_intake FROM whispers_release)
     ↓
Both pass → real intake enabled
     ↓
User submits report
     ↓
Same flow as demo, but stored with fictional=false
```

### Report Retrieval & Removal

```
User enters private code
     ↓
Client hashes code with SHA-256
     ↓
Server function in src/lib/whispers/pilot.functions.ts, forwarded to the backend /receipt route
     ↓
Server retrieves report
     ↓
If removal_requested_at is set:
   └─ Show "Report marked for removal"
   └─ Block further modifications
Else:
   └─ Show report details
   └─ Offer: extend access (once) or request removal
```

## Security Model

### Private Code Storage

- **Generated**: Client-side CSPRNG (160 bits = strong entropy)
- **Transmitted**: HTTPS only
- **Stored**: SHA-256 hash only
- **Never**: Code never appears in logs, storage, or audit trail

### Authentication

- Neon Auth (OAuth via Google)
- Bearer tokens for reviewer/editorial access
- Workspace-scoped permissions (reviewer can access workspace A only)

### Database Access

- Connection pooling with max 25 concurrent connections
- Prepared statements enabled (SQL injection protection)
- All queries use parameterized statements
- Audit trail for all modifications

## Monitoring & Observability

### Application Health

```
Pre-deploy checks:
  ✓ Git working tree clean
  ✓ TypeScript compiles
  ✓ Environment variables configured
  ✓ Recent commits exist
```

### Database Health

```
Error logging:
  - Database connection errors
  - Retry attempts (with backoff)
  - Failed operations

Load testing:
  - k6 script for 50 concurrent users
  - Performance targets: p95 < 500ms, p99 < 1000ms
```

### Incident Response

See `docs/runbook-incidents.md` for:

- P1 (Critical): Live intake down
- P2 (High): Live intake degraded
- P3 (Medium): Integration test failures
- P4 (Low): Performance/monitoring issues

## Future Improvements

### Planned

- [ ] Voice reporting (Cloudflare Workers AI transcription)
- [ ] Translation layer (Google Cloud Translation)
- [ ] Error tracker (not installed; see progress.md, Things to do later)
- [ ] Load testing (k6 baseline)

### Deferred

- [ ] Spend caps for voice/translation (operator-managed)
- [ ] Real-time monitoring dashboard
- [ ] Advanced analytics

## References

- **Governance**: `docs/governance/`
- **Database Migrations**: `drizzle/neon/`
- **Staging intake walkthrough**: not yet rewritten; see progress.md, Things to do later
- **Incident Runbook**: `docs/runbook-incidents.md`
