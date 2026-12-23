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

## Existing post-restart SCOUT session evidence

The existing D-drive Omega durable journal (`runs/darkforge-omega-journal.jsonl`) contains three genuine, successful SCOUT tool-execution records inspected from its tail. All three are retained below as separate post-restart sessions; each reported 12 scanned files and 0 findings. No session has been removed or combined.

| Journal result timestamp (UTC) | Time (IST) | Workflow lineage | Result |
|---|---|---|---|
| 2026-12-22 06:07:01.218Z | 11:37:01.218 | `workflow_lineage_1332d4a0-aa63-4241-84f2-1aa8c1a7586f` | SCOUT succeeded; 12 files; 0 findings |
| 2026-12-22 06:07:15.573Z | 11:37:15.573 | `workflow_lineage_2dfd6330-d98b-451f-ad90-b5d3371c7501` | SCOUT succeeded; 12 files; 0 findings |
| 2026-12-22 06:07:30.069Z | 11:37:30.069 | `workflow_lineage_39aa6e71-2d46-4676-8e71-059c93ffddf8` | SCOUT succeeded; 12 files; 0 findings |

These are three separate workflow lineage IDs. They provide evidence of three successful SCOUT executions in the existing journal. They must not be represented as one workflow resuming from a previous checkpoint.

## Result

- **Verified:** The supervisor process was stopped and restarted.
- **Verified:** The restarted supervisor was observed running SCOUT executions.
- **Verified:** Three successful SCOUT journal records were inspected; each scanned 12 files and reported 0 findings.
- **Not verified:** Omega resumed a previously pending workflow step from its durable checkpoint.
- **Not verified:** FIXER executed after restart using findings preserved from before the interruption.

**This is an incomplete pull-the-plug recovery test, not proof of successful Omega checkpoint recovery or FIXER-after-recovery execution.** The three SCOUT sessions are retained as valid evidence of post-restart SCOUT activity, not upgraded into claims they do not establish.

The three sessions above are evidence of post-restart SCOUT activity only. They are not six hours of elapsed runtime and must not be counted as satisfying the separate six-hour unattended-run requirement. Preserve the six-hour run evidence separately under `evidence/six-hour-run/`.
