# Incident Runbook for Whispers

This document outlines response procedures for common production incidents affecting the Whispers intake system.

## Severity Levels

- **P1 (Critical)**: Live intake is completely unavailable or accepting reports incorrectly
- **P2 (High)**: Live intake has degraded performance or partial failures
- **P3 (Medium)**: Issues affecting specific features or small groups of users
- **P4 (Low)**: Documentation issues, cosmetic bugs, or low-impact issues

---

## P1: Live Intake Completely Down

### Symptoms

- Reports cannot be submitted
- 500 errors on `/report` endpoint
- Database connection errors in logs
- Error rate > 50%

### Immediate Action (First 5 minutes)

1. **Verify the outage**
   - Check the public report page: `curl -s -o /dev/null -w "%{http_code}\n" https://whispers-neon-pilot.whispers-by-arsh.workers.dev/report` (expect 200; the page says whether real reporting is open)
   - Check error logs: Search for "liveIntakeReadiness_failed" or "release_state_unavailable"

2. **Check database connectivity**
   - Is `DATABASE_URL` environment variable set?
   - Can you connect to the Neon database directly?
   - Run: `SELECT live_intake FROM public.whispers_release WHERE id='pilot'`

3. **Check the gate status**
   - Verify `whispers_release.live_intake = true`
   - Check `WHISPERS_LIVE_INTAKE_ENABLED` environment variable is `"true"`

4. **Assess impact**
   - How many users are affected?
   - Are reports being lost or just delayed?
   - Is reviewer workspace still functional?

### Investigation (Next 15 minutes)

1. **Database issues**
   - Check connection pool status: max connections, active connections
   - Look for pool exhaustion: `max: 25` should be sufficient
   - Check for connection timeouts in logs

2. **Recent deployments**
   - Did a deployment happen in the last hour?
   - Check deployment logs for errors
   - Verify migrations applied correctly

3. **Network/infrastructure**
   - Check Cloudflare status (if applicable)
   - Verify Neon database is not under maintenance
   - Check for unusual traffic patterns

### Recovery Steps

**If database is unavailable:**
1. Run `scripts/rollback-intake.mjs` to disable live intake
2. Verify intake is disabled: `whispers_release.live_intake` should be `false`
3. Contact Neon support if database is down

**If gate is not set correctly:**
1. Verify `DATABASE_URL` and `WHISPERS_LIVE_INTAKE_ENABLED` are set
2. Restart the Worker/application
3. Kill switch (general intake only; the partner demo is unaffected): `node --env-file=<ignored env file> scripts/rollback-intake.mjs --target production --apply`, after reading the dry run first.
4. Re-enable intake: `UPDATE public.whispers_release SET live_intake = true WHERE id='pilot'`

**If a recent deployment broke intake:**
1. Identify the last working deployment
2. Roll the Worker back: `npx wrangler@4.171.0 rollback <version-id> --config wrangler.production.jsonc` (get the previous id from `npx wrangler@4.171.0 deployments list --config wrangler.production.jsonc`)
3. Wait for rollback to complete (2-5 minutes)
4. Verify intake is working again

### Post-Incident

- [ ] Root cause analysis: What specifically caused the incident?
- [ ] Preventative measure: How can we prevent this in the future?
- [ ] Monitoring: Did our alerts catch this? If not, why?
- [ ] Documentation: Update this runbook if needed

---

## P2: Live Intake Degraded (High Error Rate or Slow)

### Symptoms

- Reports submitting but with delays
- Error rate 10-50%
- Response time > 2 seconds
- Some users report success, others report failure

### Immediate Action (First 5 minutes)

1. **Assess database performance**
   - Check active connections: should be < 25
   - Monitor query execution time
   - Look for slow queries in logs

2. **Check for resource exhaustion**
   - Is the Worker near CPU/memory limits?
   - Are database connections being held too long?

3. **Monitor the error messages**
   - Retry errors (transient) vs. permanent errors
   - Are certain endpoints affected more than others?

### Recovery Steps

1. **If database connections are exhausted:**
   - Check if connections are properly closed
   - Verify prepared statements are enabled: `prepare: true`
   - Consider temporarily scaling down traffic by updating intake gate

2. **If slow database queries:**
   - Check for missing indexes
   - Review recent schema changes
   - Run `EXPLAIN ANALYZE` on slow queries

3. **If Worker is overloaded:**
   - Scale up Worker resources if available
   - Consider rate limiting to fair-share traffic
   - Check for memory leaks in application code

---

## P3: Integration Tests Failing

### Symptoms

- Pre-deploy checks failing
- Database gate tests failing
- Retention policy tests failing

### Recovery Steps

1. Run tests locally: `npm test`
2. If failing, review the test output for specific assertion failures
3. Check if schema migration is required: `scripts/migrate-neon.mjs`
4. Verify database state matches expected schema

---

## P4: Performance Issues or Monitoring Gaps

### Recovery Steps

1. **Error tracking is not installed.** Logs are console lines only (see progress.md, Things to do later).

2. **Set up log aggregation:**
   - Forward logs to a centralized logging service
   - Set up alerts for high error rates

3. **Load test the system:**
   - Run `k6 run scripts/load-test.k6.js` to validate performance
   - Adjust configuration if needed

---

## Escalation Contacts

- **Database (Neon)**: Check https://status.neon.tech or contact support
- **Infrastructure (Cloudflare)**: Check https://www.cloudflarestatus.com
- **Code issues**: Check GitHub Actions CI logs for recent failures

---

## Prevention Checklist

- [ ] Database connection pool settings reviewed against load-test evidence (currently max 3)
- [ ] Error tracking installed (not yet; console logging only)
- [ ] Pre-deploy health checks running
- [ ] Load tests passing before production deployment
- [ ] Integration tests covering database gates and intake flow
- [ ] Monitoring alerts configured for high error rates
- [ ] Rollback procedure documented and tested
