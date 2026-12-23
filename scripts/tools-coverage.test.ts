import assert from "node:assert/strict";
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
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

    // Exercise the SonarQube integration without making a network request.
    const sonarTool = toolByName("darkforge_sonarqube_quality_gate");
    const originalFetch = globalThis.fetch;
    const originalToken = process.env.SONAR_TOKEN;
    process.env.SONAR_TOKEN = "coverage-test-token";
    globalThis.fetch = (async (_url: URL | RequestInfo, options?: RequestInit) => {
      assert.ok(options?.headers);
      return {
        ok: true,
        json: async () => ({ projectStatus: { status: "OK", conditions: [] } })
      } as Response;
    }) as typeof fetch;
    try {
      const sonarResult = await sonarTool.execute({ projectKey: "test-project" }, context);
      assert.equal(sonarResult.status, "OK");
      assert.equal(sonarResult.projectKey, "test-project");
      assert.equal(typeof sonarResult.reportPath, "string");
      await assert.rejects(() => sonarTool.execute({ projectKey: "test-project", extra: true }, context));
    } finally {
      globalThis.fetch = originalFetch;
      if (originalToken === undefined) delete process.env.SONAR_TOKEN;
      else process.env.SONAR_TOKEN = originalToken;
    }

    // Execute the real workflow entrypoint so its approval and handoff paths
    // are included in the CI coverage report.
    const workflowRun = spawnSync(
      process.execPath,
      [join(original, "node_modules", "tsx", "dist", "cli.mjs"), join(original, "run-workflow.ts"), "--approval=true"],
      { cwd: original, encoding: "utf8", timeout: 30000 }
    );
    assert.equal(workflowRun.status, 0, workflowRun.stdout + "\\n" + workflowRun.stderr);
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
