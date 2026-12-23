import { readFileSync } from "node:fs";
import {
  AgentWorkflowRunner,
  FileOmegaDurableTaskJournalStore,
  OmegaRuntime,
  ToolRegistry,
  type AgentWorkflow
} from "@future-agi/omega-core";

import { scaffoldTools } from "./tools.ts";

const workflow = JSON.parse(
  readFileSync("./omega.workflow.json", "utf8")
) as AgentWorkflow;

const tools = new ToolRegistry();

for (const tool of scaffoldTools) {
  tools.register(tool);
}

const runtime = new OmegaRuntime({ tools });

const runner = new AgentWorkflowRunner({
  runtime,
  maxSupersteps: 10,
  journal: {
    store: new FileOmegaDurableTaskJournalStore(
      "./runs/darkforge-omega-journal.jsonl"
    ),
    runId: "darkforge-verification-run"
  }
});

const result = await runner.run(workflow, {
  input: "Scan this repository for code-quality issues. Do not modify files.",
  sessionId: "darkforge-verification",
  userId: "darkforge-local",
  workspaceId: "darkforge-workspace"
});

console.log(JSON.stringify(result, null, 2));

if (result.status === "failed" || result.status === "refused") {
  process.exitCode = 1;
}
