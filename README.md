# DARKFORGE — Autonomous AI Night Crew for Software Quality

**Your agents take the night shift.**

DARKFORGE is an autonomous AI software-quality crew designed to inspect repositories, identify technical debt, recommend safe improvements, and preserve human control through approval-gated execution.

Built for the **WeMakeDevs Night Shift Hackathon**, DARKFORGE uses Omega agents and SonarQube Cloud to support continuous, auditable software-quality operations.

## Project Overview

Software teams accumulate technical debt through unfinished tasks, TODOs, FIXMEs, duplicate code, and other maintenance issues.

DARKFORGE addresses this by assigning specialized agents to overnight software-quality work.

### Core Agents

**1. SCOUT — Repository Inspection**

- Scans repository files for TODO and FIXME markers.
- Identifies potential duplicate code.
- Collects issue evidence and prioritizes findings.
- Produces structured scan reports.

**2. FIXER — Safe Improvement Assistant**

- Receives findings from SCOUT.
- Evaluates issues and proposes improvements.
- Keeps source changes under human approval.
- Supports checkpoint-based workflow recovery.

**3. SonarQube Quality Gate**

- Connects to SonarQube Cloud.
- Retrieves project Quality Gate status.
- Uses environment-based authentication.
- Preserves the existing Quality Gate conditions.

## Architecture

```text
              DARKFORGE
                  |
             OMEGA WORKFLOW
                  |
          +-------+-------+
          |               |
        SCOUT           FIXER
          |               |
    Repository scan   Fix proposals
          |               |
          +-------+-------+
                  |
          Human Approval
                  |
           SonarQube Gate
                  |
          Reports & Evidence
```

The workflow is designed around checkpoints, traceable execution, approval controls, and recovery.

## Technology Stack

- **Omega:** Agent execution and workflow orchestration.
- **TypeScript / Node.js:** Agent implementation.
- **SonarQube Cloud:** Software-quality analysis and Quality Gate.
- **GitHub:** Source control and evidence publication.
- **JSON / JSONL:** Reports, checkpoints, and execution records.

## Six-Hour Unattended Execution Evidence

DARKFORGE completed a six-hour unattended execution run.

**Run ID:** `run-2026-12-23T09-11-06-717Z`

**Recorded runtime:** December 23, 2026, approximately 2:41 PM–8:41 PM IST.

The execution evidence includes:

| File | Purpose |
|---|---|
| `evidence/6-hour-proof/checkpoint.json` | Run checkpoint |
| `evidence/6-hour-proof/execution.log` | Execution history |
| `evidence/6-hour-proof/timestamps.log` | Timestamped cycle records |

The supervisor recorded successful cycles and completion of the six-hour active-runtime requirement.

## Pull-the-Plug Recovery Evidence

DARKFORGE includes checkpoint-based recovery testing.

The recovery evidence is available in:

`evidence/6-hour-checkpoint-test/`

| File | Purpose |
|---|---|
| `checkpoint.json` | Recovery checkpoint |
| `execution.log` | Recovery execution records |
| `timestamps.log` | Recovery timestamps |

The recovery test checks that the workflow can resume from saved progress after interruption rather than unnecessarily repeating completed work.

Original evidence files are preserved in the repository.

## SonarQube Integration

**Project key:** `sageenak893-sk_my-night-shift`

DARKFORGE includes a local SonarQube Quality Gate integration:

- Workflow node: `sonarqube-analysis`
- Tool: `darkforge_sonarqube_quality_gate`
- Authentication: `SONAR_TOKEN` environment variable
- Quality Gate: Previously verified as `OK` on the main branch.

The existing Quality Gate conditions have not been weakened.

SonarQube credentials must never be committed to GitHub.

## Human Approval and Reliability

DARKFORGE is designed for responsible automation.

- FIXER recommendations remain subject to human approval.
- Checkpoints preserve workflow progress.
- Execution logs support auditing.
- Recovery mechanisms help avoid repeating completed work.
- SonarQube provides an additional quality-control checkpoint.

The goal is not unrestricted autonomous code modification. It is trustworthy, reviewable software-quality automation.

## Repository Structure

```text
my-night-shift/
├── darkforge-omega-runner.ts
├── darkforge-supervisor.js
├── omega.agent.json
├── omega.workflow.json
├── tools.ts
├── scripts/
├── evidence/
│   ├── 6-hour-proof/
│   │   ├── checkpoint.json
│   │   ├── execution.log
│   │   └── timestamps.log
│   └── 6-hour-checkpoint-test/
│       ├── checkpoint.json
│       ├── execution.log
│       └── timestamps.log
├── package.json
├── README.md
└── LICENSE
```

## Setup

### Requirements

- Node.js
- npm
- Omega CLI
- SonarQube Cloud credentials for Quality Gate integration

### Install dependencies

```bash
npm install
```

### Configure environment variables

Set your SonarQube token securely:

**PowerShell:**

```powershell
$env:SONAR_TOKEN = Read-Host -MaskInput -Prompt "SonarQube Token"
```

Do not paste credentials into source code or commit them.

### Run DARKFORGE

```bash
npm start
```

### Validate the project

```bash
npm run typecheck
omega validate --spec omega.agent.json --json
omega workflow validate omega.workflow.json --json
```

Use the configured workflow runner for agent execution.

## Security

- No API tokens or passwords should be committed.
- Environment variables are used for credentials.
- Human approval is retained for sensitive execution.
- The SonarQube Quality Gate must not be weakened to obtain a passing result.
- Execution evidence is retained for review.

## Hackathon Demonstration

The three-minute demonstration should show:

1. DARKFORGE project and Tirion development environment.
2. Omega agent execution.
3. SCOUT repository inspection.
4. FIXER recommendations and approval controls.
5. SonarQube Quality Gate integration.
6. Six-hour execution evidence.
7. Checkpoint-based interruption and recovery proof.

## Project Links

- **GitHub Repository:** https://github.com/sageenak893-sk/my-night-shift
- **SonarQube Cloud:** Search for project key `sageenak893-sk_my-night-shift` in your SonarQube Cloud account.

## License

This project is released under the MIT License. See [LICENSE](LICENSE).

---

**DARKFORGE — Build while the team sleeps. Deliver quality when they wake.**