import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// ES module __dirname replacement
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const EVIDENCE_DIR = path.join(__dirname, 'evidence', '6-hour-proof');
const EXEC_LOG = path.join(EVIDENCE_DIR, 'execution.log');
const TS_LOG = path.join(EVIDENCE_DIR, 'timestamps.log');
const SCOUT_LOG = path.join(EVIDENCE_DIR, 'scout-results.log');
const FIXER_LOG = path.join(EVIDENCE_DIR, 'fixer-results.log');
const RECOVERY_LOG = path.join(EVIDENCE_DIR, 'recovery.log');
const MORNING_REPORT = path.join(EVIDENCE_DIR, 'morning-report.md');
const FINAL_SUMMARY = path.join(EVIDENCE_DIR, 'final-summary.md');

if (!fs.existsSync(EVIDENCE_DIR)) fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

// Checkpoint file path
const CHECKPOINT_FILE = path.join(EVIDENCE_DIR, 'checkpoint.json');

function loadCheckpoint() {
  if (fs.existsSync(CHECKPOINT_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(CHECKPOINT_FILE, 'utf8'));
    } catch (e) {
      logExecution('Checkpoint load failed: ' + e);
    }
  }
  return null;
}

function saveCheckpoint(state) {
  try {
    fs.writeFileSync(CHECKPOINT_FILE, JSON.stringify(state, null, 2));
  } catch (e) {
    logExecution('Checkpoint save failed: ' + e);
  }
}

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
const SAFE_DELAY_MS = 10 * 1000;
// Checkpoint-aware start time/runId
let startTime = new Date();
let startISO = startTime.toISOString();
let runId = `run-${startISO.replace(/[:.]/g, '-')}`;
let completedCycles = 0;
let checkpoint = loadCheckpoint();
if (checkpoint) {
  startISO = checkpoint.startISO;
  startTime = new Date(startISO);
  runId = checkpoint.runId;
  completedCycles = checkpoint.completedCycles;
  logExecution(`Resuming from checkpoint: cycles completed=${completedCycles}`);
}
fs.appendFileSync(TS_LOG, `[START] ${startISO}\n`);

function logExecution(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  fs.appendFileSync(EXEC_LOG, line + '\n');
  fs.fdatasyncSync(fs.openSync(EXEC_LOG, 'a')); // Flush for evidence
}

function logTimestamp(tag) {
  fs.appendFileSync(TS_LOG, `[${tag}] ${new Date().toISOString()}\n`);
  fs.fdatasyncSync(fs.openSync(TS_LOG, 'a'));
}

function wait(ms) {
  return new Promise(res => setTimeout(res, ms));
}

async function runWorkflow(cycleNum) {
  return new Promise(resolve => {
    logTimestamp(`CYCLE_START_${cycleNum}`);
    logExecution(`Cycle ${cycleNum}: Starting`);
    const tsxCli = path.join(__dirname, 'node_modules', 'tsx', 'dist', 'cli.mjs');
    execFile(process.execPath, [tsxCli, path.join(__dirname, 'darkforge-omega-runner.ts')], {cwd: __dirname, timeout: 6*60*60*1000, windowsHide: true}, (err, stdout, stderr) => {
      const finish = new Date();
      logTimestamp(`CYCLE_END_${cycleNum}`);
      if (err) {
        logExecution(`Cycle ${cycleNum}: FAILED :: ${err}`);
        fs.appendFileSync(EXEC_LOG, `ERR_STACK: ${(err && err.stack) || ''}\n`);
        // appendFileSync reliably flushes to disk on Node; explicit fdatasync unnecessary
      } else {
        logExecution(`Cycle ${cycleNum}: Completed successfully.`);
      }
      // Record only journal metadata to prevent unbounded log duplication.
      try {
        const journalPath = path.join(__dirname, 'runs', 'darkforge-omega-journal.jsonl');
        const journalSize = fs.existsSync(journalPath) ? fs.statSync(journalPath).size : 0;
        logExecution(`Cycle ${cycleNum}: Omega journal size=${journalSize} bytes.`);
      } catch (e) {
        logExecution(`Cycle ${cycleNum}: Journal metadata unavailable - ${e.message}`);
      }
      resolve();
    });
  });
}

async function supervisor() {
  logExecution(`Supervisor started: ${startISO}`);
  let timeElapsedMs = checkpoint && checkpoint.timeElapsedMs ? checkpoint.timeElapsedMs : 0;
  const sixHoursMs = SIX_HOURS_MS;
  let sessionStartMs = Date.now();
  let cycle = completedCycles + 1;

  try {
    while (timeElapsedMs + (Date.now() - sessionStartMs) < sixHoursMs) {
      await runWorkflow(cycle);
      completedCycles++;
      await wait(SAFE_DELAY_MS);

      timeElapsedMs += Date.now() - sessionStartMs;
      sessionStartMs = Date.now();

      saveCheckpoint({
        runId,
        startISO,
        completedCycles,
        timeElapsedMs
      });

      cycle++;
    }

    logExecution('Supervisor complete: Six hours of active runtime elapsed.');
    fs.appendFileSync(TS_LOG, `[END] ${new Date().toISOString()}\n`);
    saveCheckpoint({ runId, startISO, completedCycles, timeElapsedMs });
  } catch (e) {
    timeElapsedMs += Date.now() - sessionStartMs;
    logExecution('Supervisor interrupted: ' + e);
    saveCheckpoint({ runId, startISO, completedCycles, timeElapsedMs });
    throw e;
  }
}

void supervisor().catch(error => {
  logExecution('Supervisor fatal error: ' + (error instanceof Error ? error.stack || error.message : String(error)));
  process.exitCode = 1;
});
