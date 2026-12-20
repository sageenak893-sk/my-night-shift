import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  rmSync
} from "node:fs";
import { tmpdir } from "node:os";
import { join, basename, dirname } from "node:path";

import runScout from "./darkforge-scout.js";
import runFixer from "./darkforge-fixer.js";

async function main() {
  const originalCwd = process.cwd();
  const tempRoot = mkdtempSync(join(tmpdir(), "darkforge-recovery-"));

  try {
    process.chdir(tempRoot);

    mkdirSync("src", { recursive: true });
    writeFileSync(
      join("src", "fixture.ts"),
      "// TODO: recovery test\nexport const value = 42;\n",
      "utf8"
    );

    // Phase 1: SCOUT completes before the simulated interruption.
    const scoutOutput = await runScout();
    const runId = basename(dirname(scoutOutput.reportPath));
    const checkpointPath = join("runs", runId, ".checkpoint.json");

    assert.ok(scoutOutput.issues.length > 0, "SCOUT should detect the TODO");

    let checkpoint = JSON.parse(readFileSync(checkpointPath, "utf8"));

    assert.ok(checkpoint.completed.includes("scout"));
    assert.ok(!checkpoint.completed.includes("fixer"));

    console.log("PASS: SCOUT checkpoint saved before interruption.");

    // Phase 2: Resume the pending FIXER step from SCOUT's saved report.
    const savedScout = JSON.parse(
      readFileSync(scoutOutput.reportPath, "utf8")
    );

    const fixerInput = {
      issues: savedScout.issues,
      approval: false,
      runId
    };

    const fixerOutput = await runFixer(fixerInput);

    assert.ok(!fixerOutput.error, fixerOutput.error);
    assert.ok(fixerOutput.proposedFixes.length > 0);

    checkpoint = JSON.parse(readFileSync(checkpointPath, "utf8"));

    assert.ok(checkpoint.completed.includes("scout"));
    assert.ok(checkpoint.completed.includes("fixer"));

    console.log("PASS: FIXER resumed and completed the pending step.");

    // Phase 3: Re-run FIXER and verify completed work is not duplicated.
    const repeatedOutput = await runFixer(fixerInput);

    assert.equal(repeatedOutput.timestamp, fixerOutput.timestamp);
    assert.equal(JSON.stringify(repeatedOutput.proposedFixes), JSON.stringify(fixerOutput.proposedFixes));
    assert.equal(JSON.stringify(repeatedOutput.fixedIssues), JSON.stringify(fixerOutput.fixedIssues));

    console.log("PASS: Recovery did not duplicate FIXER work.");
    console.log("\nAll DARKFORGE recovery tests passed.");
  } finally {
    process.chdir(originalCwd);
    rmSync(tempRoot, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error("DARKFORGE recovery test failed:", error);
  process.exitCode = 1;
});
