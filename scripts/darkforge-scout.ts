import { pathToFileURL } from "node:url";
import {
  writeFileSync,
  mkdirSync,
  existsSync,
  readFileSync
} from "node:fs";
import { join } from "node:path";
import { main as scanRepoMain } from "./scan-repo.js";
import type { Issue } from "./scanner.js";

export interface ScoutOutput {
  scannedFiles: number;
  totalIssues: number;
  issues: Issue[];
  reportPath: string;
  timestamp: string;
}

interface Checkpoint {
  runId: string;
  started: string;
  completed: string[];
  pending: string[];
  timestamp?: string;
  lastStep?: string | null;
}

async function runScout(): Promise<ScoutOutput> {
  const timestamp = new Date().toISOString();
  const runId = `run-${timestamp.replace(/[:.]/g, "-")}`;
  const runDir = join("runs", runId);

  try {
    mkdirSync(runDir, { recursive: true });

    const reportPath = join(runDir, "scout-report.json");
    const result = scanRepoMain();

    const output: ScoutOutput = {
      ...result,
      reportPath,
      timestamp
    };

    writeFileSync(
      reportPath,
      JSON.stringify(output, null, 2),
      "utf8"
    );

    const checkpointPath = join(runDir, ".checkpoint.json");

    let checkpoint: Checkpoint = {
      runId,
      started: timestamp,
      completed: [],
      pending: ["scout", "fixer"],
      timestamp,
      lastStep: null
    };

    if (existsSync(checkpointPath)) {
      checkpoint = JSON.parse(
        readFileSync(checkpointPath, "utf8")
      ) as Checkpoint;
    }

    if (!checkpoint.completed.includes("scout")) {
      checkpoint.completed.push("scout");
    }

    checkpoint.pending = checkpoint.pending.filter(
      step => step !== "scout"
    );

    if (!checkpoint.pending.includes("fixer") &&
        !checkpoint.completed.includes("fixer")) {
      checkpoint.pending.push("fixer");
    }

    checkpoint.timestamp = timestamp;
    checkpoint.lastStep = "scout";

    writeFileSync(
      checkpointPath,
      JSON.stringify(checkpoint, null, 2),
      "utf8"
    );

    console.log("DARKFORGE SCOUT completed.");
    console.log(`Report saved: ${reportPath}`);
    console.log("SCOUT checkpoint saved.");

    return output;
  } catch (error) {
    console.error("SCOUT encountered an error:", error);
    throw error;
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  runScout()
    .then(output => console.log(JSON.stringify(output, null, 2)))
    .catch(() => process.exit(1));
}

export default runScout;
