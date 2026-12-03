# Staging Intake Testing Guide

**Objective**: Test the full intake flow on staging with the owner as the only submitter.

**Staging URL**: https://staging-neon-whispers-neon-pilot.whispers-by-arsh.workers.dev

---

## Prerequisites

- Neon Auth account with verified email (used for staging)
- Private code (160-bit, generated client-side, never shared)
- Access to the Neon database to verify entries

---

## Test Flow

### Test 1: Submit a Report

1. **Navigate to**: https://staging-neon-whispers-neon-pilot.whispers-by-arsh.workers.dev/report
2. **Sign in**: Use your Neon Auth account (the one allowlisted in `WHISPERS_PILOT_TESTER_IDS`)
3. **Fill form**:
   - Workspace: select "ua" (fictional-pilot)
   - Sensitivity: "standard"
   - Summary: "Staging intake test report"
   - Details: "This is a test of the intake flow on staging"
   - Concern: "Humanitarian conditions"
   - **Important**: Do NOT enter name, contact, or exact location
4. **Submit**
5. **Copy the private code** shown (160-character hex string)
6. **Store securely** — you'll need this to retrieve and manage the report

**Expected outcome**: 
- Report appears in reviewer workspace
- Private code is generated and displayed
- Entry recorded in `whispers_reports` table with 30-day expiration

### Test 2: Return with Private Code

1. **Navigate back** to: https://staging-neon-whispers-neon-pilot.whispers-by-arsh.workers.dev/report
2. **Click "I already submitted"**
3. **Paste the private code** from Test 1
4. **Verify**:
   - Report summary is displayed
   - Current expiration date is shown (~30 days from submission)
   - Option to "Remove this report" is available
   - Option to "Extend access" is available (if not yet expired)

**Expected outcome**:
- Private code is hashed and matched in database
- Report details retrieved without authentication
- Expiration and status displayed

### Test 3: Send a Message (Optional)

1. **In reviewer workspace** (at `/review/sign-in` with admin account)
2. **Find the test report** submitted in Test 1
3. **Add an internal message** (reviewer-to-staff only, not sent to submitter)
4. **Example**: "Test message — intake flow validation"

**Expected outcome**:
- Message recorded in `whispers_updates` with status "internal"
- Message appears in the report thread

### Test 4: Request Removal

1. **Navigate back** to private code page
2. **Click "Remove this report"**
3. **Confirm removal**

**Expected outcome**:
- Report marked with `removal_requested_at = now()`
- Text replaced with removal marker
- Entry in `whispers_audit` table: action='removal_requested'
- Further extensions or modifications blocked

### Test 5: Extension — First Extension (Should Succeed)

**Before expiration**, request an extension:

1. **Navigate back** to private code page
2. **Click "Extend access"** (before 30-day expiration)
3. **Select**: "Extend 20 more days"
4. **Reason**: "Staging test — first extension"
5. **Confirm**

**Expected outcome**:
- `expires_at` updated to now() + 20 days
- Entry in `whispers_audit` table: action='extend'
- Message displayed: "Access extended to [date]"
- **Important**: UI says "extend once" — this is now enforced in the database

### Test 6: Extension — Second Extension (Should Fail)

Attempt a second extension on the same report:

1. **Navigate back** to private code page
2. **Try to click "Extend access"** again
3. **Attempt to extend** another 20 days

**Expected outcome**:
- **Error message**: "Report has already been extended once"
- Database check in `whispers_extend_retention()` function:
  ```sql
  IF EXISTS(SELECT 1 FROM public.whispers_audit 
    WHERE target_id=r.id AND action='extend') 
  THEN RAISE EXCEPTION 'Report has already been extended once'
  ```
- No second extension recorded

---

## Verification

After completing all tests, verify entries in the database:

```sql
-- Check the submitted report
SELECT id, workspace, expires_at, removal_requested_at 
FROM whispers_reports 
WHERE workspace='ua' 
ORDER BY created_at DESC LIMIT 1;

-- Check audit trail (should show: submit, extend, removal_requested)
SELECT action, target_id, at 
FROM whispers_audit 
WHERE action IN ('extend', 'removal_requested') 
ORDER BY at DESC LIMIT 5;

-- Count retained vs. removed reports (optional)
SELECT 
  COUNT(*) FILTER (WHERE removal_requested_at IS NULL) as active,
  COUNT(*) FILTER (WHERE removal_requested_at IS NOT NULL) as removed
FROM whispers_reports 
WHERE workspace='ua';
```

---

## Expected Database State After Tests

| Field | Value |
|-------|-------|
| Report status | removal_requested_at = timestamp |
| Expiration | Should be 20 days from first extension |
| Audit entries | 2 rows: 1 extend, 1 removal_requested |
| Extension count | 1 (second rejected by database) |
| Text visibility | Replaced with removal marker (not shown) |

---

## Troubleshooting

| Issue | Cause | Fix |
|-------|-------|-----|
| "Real intake is closed" | `WHISPERS_LIVE_INTAKE_ENABLED ≠ "true"` | Requires staging deploy with flag set |
| Private code not accepted | Hash mismatch or expired | Copy code immediately after submit; test within 30 days |
| "Report is not active" | Removal already requested | Expected — test flow complete |
| Second extension allowed | Migration 0015 not applied to staging | Apply `drizzle/neon/0015_single_retention_extension.sql` via runner |
| Cannot extend removed report | Correct behavior | Removal blocks all modifications |

---

## Notes

- **Staging is not anonymous**: You must be the allowlisted Neon Auth user
- **No real data**: All test reports are marked `fictional: true` in metadata
- **24-hour demo data**: Separate from connected intake; demo submissions auto-expire
- **Private codes**: 160-bit CSPRNG, only SHA-256 hash stored
- **Audit trail**: All actions recorded in `whispers_audit` for compliance
- **Expiration**: 30 days by default, up to one 30-day extension, then auto-cleanup after 12 months

---

## Sign-Off

After completing all 6 tests successfully, the intake pathway is validated:

- ✅ Submit
- ✅ Retrieve with private code
- ✅ Message (optional)
- ✅ Removal
- ✅ Extension (once)
- ✅ Extension rejection (second attempt)

**Production deployment** can proceed with `deploy:production --ack=whispers-neon-pilot:replace-legacy-public-worker` once owner confirms all tests pass.
