# DARKFORGE — Pull-the-Plug Recovery Test Report

**Test date:** 23 December 2026  
**Test workspace:** D:\DARKFORGE-RECOVERY-TEST  
**Test type:** Actual Node.js process interruption and restart  
**Result:** PASS — Application-level recovery verified

## 1. Test objective

Verify that DARKFORGE can preserve completed SCOUT work, recover the same run after its Node.js process is terminated, complete pending FIXER work, and avoid duplicate execution.

## 2. Evidence timeline

| Event | Evidence |
|---|---|
| Initial SCOUT process | PID 4920 |
| SCOUT completion | 2026-12-23T04:00:49.469Z |
| Original process termination | PID 4920 no longer existed |
| Recovery process | PID 11532 |
| Recovery completed | 2026-12-23T04:05:44.294Z |
| Idempotency verified | 2026-12-23T04:06:27.567Z |

## 3. Checkpoint before recovery

Run ID: `run-2026-12-23T04-00-49-452Z`

- SCOUT: completed
- FIXER: pending
- SCOUT report: preserved after process termination
- Original process PID 4920: terminated

## 4. Recovery verification

A new Node.js process (PID 11532) loaded the saved run state and SCOUT report.

The FIXER step completed using the original run ID.

Verified results:

- `fixerCompleted`: true
- `fixerPending`: false
- Proposed fixes: 1

The recovery process did not create a new run ID.

## 5. Duplicate-work verification

A subsequent FIXER call returned the existing FIXER report.

- Repeated call: PASS
- Same report returned: true
- Duplicate work: false

Console evidence:

`FIXER: Step already completed, skipping fixes.`

`IDEMPOTENCY_VERIFIED`

## 6. Final verdict

**PASS — Application-level recovery after actual Node.js process termination.**

The test demonstrates:
1. Persistence of the SCOUT checkpoint.
2. Termination of the original process.
3. Recovery in a separate Node.js process.
4. Completion of the pending FIXER step under the same run ID.
5. Idempotent handling of repeated FIXER execution.

## 7. Scope and limitations

This test was performed in an isolated workspace on drive D:.

It proves process-level recovery of the pending application step using the saved checkpoint.

It does NOT prove:
- Automatic restart of the production DARKFORGE supervisor.
- Full computer shutdown or power-loss recovery.
- Continuous six-hour execution.
- Recovery of every possible interrupted workflow stage.

The isolated test results must not be presented as proof of those additional claims.

## 8. Supporting evidence files

- `recovery-state.json`
- `runs/run-2026-12-23T04-00-49-452Z/.checkpoint.json`
- `runs/run-2026-12-23T04-00-49-452Z/scout-report.json`
- `runs/run-2026-12-23T04-00-49-452Z/fixer-report.json`
- `recovery-result.json`
- `idempotency-result.json`
- `process-output.log`
- `process-error.log`

**Report conclusion:** The isolated DARKFORGE process-recovery test passed. The scope of the claim is limited to the evidence listed above.
