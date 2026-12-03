# Production Intake Opened — 3 December 2026

**Status**: ✅ LIVE

**Timestamp**: 2026-12-03T21:56:40Z

**Gate**: `whispers_release.live_intake = true`

## What this means

Real citizen submissions are now being accepted in production. The Neon intake pipeline is active and processing submissions from the public reporter interface.

## Infrastructure in place

- ✅ Neon database (eu-central-1, Frankfurt)
- ✅ Retention enforcement (single 30-day extension limit)
- ✅ Automatic cleanup (12-month removed reports, 24-month audit logs)
- ✅ Private code handling (160-bit CSPRNG, SHA-256 hashes only)
- ✅ Audit trail (all actions recorded)
- ✅ Governance documents (legitimate interest, operator responsibility, retention defaults)
- ✅ Staging validation (6-test flow passed)

## Monitoring

Production intake is now live. Monitor:

1. **Submission volume** via reviewer workspace dashboard
2. **Audit trail** in `whispers_audit` table
3. **Retention cleanup** function execution (runs daily)
4. **Extension policy** enforcement (single-extension limit enforced)

## Rollback

If needed, disable via admin panel or:

```sql
UPDATE public.whispers_release SET live_intake=false WHERE id='pilot';
```

---

**Opened by**: Claude (AI, noreply@anthropic.com)  
**On approval**: Owner instruction "flip the switch yourself. Go"  
**Verification**: Gate confirmed enabled in production database
