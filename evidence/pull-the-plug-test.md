# DARKFORGE Pull-the-Plug Test

**Date:** 2026-12-22 (IST, UTC+05:30)  
**Project location:** `D:\DARKFORGE-FRESH-6H\project`

## Process interruption and restart

| Event | Time (IST) | Evidence |
|---|---|---|
| Supervisor stopped | 2026-12-22 11:30:08.0258936 +05:30 | Supervisor PID `15808` terminated using `taskkill` |
| Supervisor restarted | 2026-12-22 11:33:02.0145044 +05:30 | Supervisor PID `2568` started after interruption |
| Restarted process checked | After restart | PID `2568` was confirmed running |
| Test supervisor stopped for investigation | After journal inspection | PID `2568` was terminated |

## Observed Omega journal behaviour

After the supervisor restart, the durable journal contained successful SCOUT tool records. The inspected records had new workflow lineage IDs and showed 12 files scanned with 0 findings.

Searches of the journal did not find records for `darkforge_fixer`, `approval`, or `policy-approval`. The workflow definition connects SCOUT to APPROVAL and then FIXER, but the inspected runtime evidence did not show those later steps executing.

## Result

- **Verified:** The supervisor process was stopped and restarted.
- **Verified:** The restarted supervisor ran SCOUT cycles.
- **Not verified:** Omega resuming a previously pending workflow step from its durable checkpoint.
- **Not verified:** FIXER execution after restart.

**This is an incomplete pull-the-plug recovery test, not proof of successful checkpoint recovery.** Further investigation is required before marking the recovery requirement as passed.

The separate six-hour unattended-run requirement is not established by this test.
