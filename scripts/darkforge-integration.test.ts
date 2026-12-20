
import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";

import runScout from "./darkforge-scout.js";
import runFixer from "./darkforge-fixer.js";

async function testScoutToFixerIntegration() {
  const originalCwd = process.cwd();
  const tempRoot = mkdtempSync(join(tmpdir(), "darkforge-integration-"));

  try {
    process.chdir(tempRoot);

    // Create a real source file containing a detectable TODO.
    mkdirSync("src", { recursive: true });

    const fixturePath = join("src", "fixture.ts");
    const originalSource =
      "// TODO: integration test finding\nexport const value = 42;\n";

    writeFileSync(fixturePath, originalSource, "utf8");

    // Step 1: Run SCOUT against the temporary repository.
    const scoutOutput = await runScout();

    assert.ok(scoutOutput.reportPath, "SCOUT report path is missing");

    const scoutReport = JSON.parse(
      readFileSync(scoutOutput.reportPath, "utf8")
    );

    assert.ok(
      scoutReport.totalIssues > 0,
      "SCOUT did not detect the fixture TODO"
    );

    const todoIssue = scoutReport.issues.find(
      (issue: { type: string }) => issue.type === "TODO"
    );

    assert.ok(todoIssue, "SCOUT did not return a TODO finding");

    console.log("PASS: SCOUT detected the fixture TODO.");

    // Derive the same run ID used by SCOUT.
    const runId = basename(dirname(scoutOutput.reportPath));

    // Step 2: Pass SCOUT's actual findings to FIXER.
    const fixerOutput = await runFixer({
      issues: scoutReport.issues,
      approval: false,
      runId
    });

    assert.ok(!fixerOutput.error, fixerOutput.error);

    assert.ok(
      fixerOutput.proposedFixes.some(
        (fix: { type: string; status: string }) =>
          fix.type === "TODO" && fix.status === "suggested"
      ),
      "FIXER did not create a suggestion for SCOUT's TODO"
    );

    assert.equal(
      fixerOutput.fixedIssues.length,
      0,
      "FIXER should not apply changes without approval"
    );

    assert.equal(
      fixerOutput.changedFiles.length,
      0,
      "FIXER should not change source files in advisory mode"
    );

    assert.equal(
      readFileSync(fixturePath, "utf8"),
      originalSource,
      "The original fixture source was modified"
    );

    console.log("PASS: FIXER received SCOUT findings and generated suggestions.");
    console.log("PASS: FIXER did not modify source files.");

    // Step 3: Verify both agents recorded completion in one checkpoint.
    const checkpointPath = join("runs", runId, ".checkpoint.json");

    const checkpoint = JSON.parse(
      readFileSync(checkpointPath, "utf8")
    );

    assert.ok(
      checkpoint.completed.includes("scout"),
      "SCOUT completion is missing from the checkpoint"
    );

    assert.ok(
      checkpoint.completed.includes("fixer"),
      "FIXER completion is missing from the checkpoint"
    );

    console.log("PASS: Shared checkpoint records SCOUT and FIXER.");

    console.log("\nAll SCOUT → FIXER integration tests passed.");
  } finally {
    process.chdir(originalCwd);
    rmSync(tempRoot, { recursive: true, force: true });
  }
}

testScoutToFixerIntegration().catch(error => {
  console.error("Integration test failed:", error);
  process.exitCode = 1;
});
