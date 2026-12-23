import assert from "node:assert/strict";
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { scaffoldTools } from "../tools.js";
import { scaffoldSkills } from "../skills.js";

const toolByName = (name: string) => {
  const found = scaffoldTools.find((item) => item.name === name);
  assert.ok(found, `Missing tool: ${name}`);
  return found as any;
};

async function main() {
  const original = process.cwd();
  const temp = mkdtempSync(join(tmpdir(), "darkforge-tools-"));
  const learned: string[] = [];
  const context = {
    learn: async (entry: { source: string }) => { learned.push(entry.source); }
  };

  try {
    process.chdir(temp);
    mkdirSync("src", { recursive: true });
    writeFileSync("src/sample.ts", "export const value = 42;\\n");

    assert.equal(scaffoldSkills.length, 1);
    assert.equal(scaffoldSkills[0].name, "approval-aware-execution");

    const scout = await toolByName("darkforge_scout").execute({}, context);
    assert.equal(typeof scout.scannedFiles, "number");

    const fixer = toolByName("darkforge_fixer");
    await assert.rejects(() => fixer.execute({ issues: "bad", approval: false }, context));
    await assert.rejects(() => fixer.execute({
      issues: [{
        file: "src/sample.ts", line: 1, type: "FIXME", message: "risk",
        evidence: "// FIXME", severity: "High", priority: 1, reason: "risk"
      }],
      approval: true
    }, context));

    const lowSeverity = await fixer.execute({
      issues: [{
        file: "src/sample.ts", line: 1, type: "TODO", message: "todo",
        evidence: "// TODO", severity: "Low", priority: 3, reason: "todo",
        suggestedFix: "complete"
      }],
      approval: false,
      runId: "covered-fixer"
    }, context);
    assert.equal(Array.isArray(lowSeverity.proposedFixes), true);

    for (const name of ["approval_request", "search_docs", "create_ticket"]) {
      const result = await toolByName(name).execute({ sample: true }, context);
      assert.equal(result.tool, name);
    }
    assert.deepEqual(learned, ["approval_request", "search_docs", "create_ticket"]);

    const nightShift = await toolByName("darkforge_night_shift").execute({}, context);
    assert.equal(nightShift.status, "completed");
  } finally {
    process.chdir(original);
    rmSync(temp, { recursive: true, force: true });
  }
  console.log("DARKFORGE tool coverage tests passed.");
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
