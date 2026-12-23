// DARKFORGE FIXER Agent Entrypoint
// Accepts SCOUT findings, proposes and applies fixes with approval.

import { pathToFileURL } from 'node:url';
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import { join, resolve, relative, isAbsolute } from 'node:path';
import * as fs from 'node:fs';
import type { Issue } from './scanner.js';

export interface FixerInput {
  issues: Issue[];
  approval: boolean;
  runId?: string;
  baseDir?: string;
}

// Deterministic, narrow patch interface (for future deterministic fixes)
interface DeterministicPatch {
  file: string;                  // Repository relative
  line: number;                  // Line number (1-based)
  original: string;              // The exact string to match at line
  replacement: string;           // The exact string to substitute
  context?: {
    pre: string; // Lines before (for disambiguation)
    post: string; // Lines after
  }
}

type FixStatus = 'suggested' | 'skipped_unsupported' | 'rejected' | 'applied' | 'failed';

export interface FixEvidence {
  before?: string;
  after?: string;
  diff?: string;
  error?: string;
}

export interface FixerOutput {
  fixedIssues: Array<Issue & { status: FixStatus; applicationEvidence?: FixEvidence; }>;
  proposedFixes: Array<Issue & { status: FixStatus; applicationEvidence?: FixEvidence; }>;
  changedFiles: string[];
  reportPath: string;
  timestamp: string;
  error?: string;
}

async function runFixer(input: FixerInput): Promise<FixerOutput> {
  const {
    issues,
    approval,
    baseDir = '.'
  } = input;
  const timestamp = new Date().toISOString();
  const runId = input.runId || `run-${timestamp.replace(/[:.]/g, "-")}`;
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/.test(runId)) {
    throw new Error("Invalid runId: only letters, numbers, underscores and hyphens are allowed.");
  }
  const repositoryRoot = resolve(baseDir);
  const runsDir = resolve(repositoryRoot, "runs");
  const runDir = resolve(runsDir, runId);
  const relativeRunDir = relative(runsDir, runDir);
  if (isAbsolute(relativeRunDir) || relativeRunDir.startsWith("..")) {
    throw new Error("FIXER run directory must remain inside the repository runs directory.");
  }
  mkdirSync(runDir, { recursive: true });
  const checkpointPath = join(runDir, '.checkpoint.json');
  type Checkpoint = {
  runId: string;
  started: string;
  completed: string[];
  pending: string[];
  timestamp?: string;
  lastStep?: string | null;
};
let checkpoint: Checkpoint = {
  runId,
  started: timestamp,
  completed: [],
  pending: ['fixer'],
  timestamp,
  lastStep: null
};
  if (existsSync(checkpointPath)) {
    checkpoint = JSON.parse(readFileSync(checkpointPath, 'utf8'));
    if (checkpoint.completed.includes('fixer')) {
      console.log('FIXER: Step already completed, skipping fixes.');
      const reportPath = join(runDir, 'fixer-report.json');
      return JSON.parse(readFileSync(reportPath, 'utf8'));
    }
  }
  type ProposedFix = Issue & { status: FixStatus; applicationEvidence?: FixEvidence };
  const proposedFixes: ProposedFix[] = [];
  const fixedIssues: ProposedFix[] = [];
  const changedFiles: string[] = [];
  try {
    // Propose support for deterministic fixes in the future. For now, only suggestion/advisory mode.
    for (const issue of issues) {
      if (!issue.suggestedFix) continue;
      proposedFixes.push({
        ...issue,
        status: 'suggested',
        applicationEvidence: undefined
      });
    }
    if (approval) {
      for (const fix of proposedFixes) {
        // Cannot apply, because only advisory suggestions exist; skip/report
        fixedIssues.push({ ...fix, status: 'skipped_unsupported' });
      }
    }
    const reportPath = join(runDir, 'fixer-report.json');
    writeFileSync(reportPath, JSON.stringify({proposedFixes, fixedIssues, changedFiles, timestamp}, null, 2));
    checkpoint.completed.push('fixer');
    checkpoint.pending = checkpoint.pending.filter(s => s !== 'fixer');
    checkpoint.timestamp = timestamp;
    checkpoint.lastStep = 'fixer';
    writeFileSync(checkpointPath, JSON.stringify(checkpoint, null, 2));
    return { proposedFixes, fixedIssues, changedFiles, reportPath, timestamp };
  } catch (error) {
    const errStr = error instanceof Error ? error.message : String(error);
    console.error('FIXER encountered an error:', error);
    return { proposedFixes, fixedIssues, changedFiles, reportPath: '', timestamp, error: errStr };
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Read input from file or stdin for script use
  let inputPath = process.argv[2];
  try {
    let input: FixerInput;
    if (inputPath) {
      input = JSON.parse(readFileSync(inputPath, 'utf8'));
    } else {
      input = JSON.parse(fs.readFileSync(0, 'utf-8'));
    }
    runFixer(input)
      .then(out => {
        console.log(JSON.stringify(out, null, 2));
        if (out.error) process.exitCode = 1;
      })
      .catch(error => {
        console.error("FIXER execution failed:", error);
        process.exitCode = 1;
      });
  } catch (error) {
    console.error('Invalid input:', error);
    process.exit(1);
  }
}

export default runFixer;
