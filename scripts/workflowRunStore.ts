import { FileWorkflowRunStore } from "@future-agi/omega-core";
import { existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";

// Common file store for workflow runs
export default class DurableWorkflowRunStore {
  static makeStoreFile(runId: string) {
    // Run store file path (per run)
    if (!existsSync("runs")) mkdirSync("runs");
    return join("runs", `${runId}.workflow-run.json`);
  }
  static create(runId: string) {
    const path = DurableWorkflowRunStore.makeStoreFile(runId);
    // Parent dirs
    const dir = dirname(path);
    if (!existsSync(dir)) mkdirSync(dir, {recursive:true});
    return new FileWorkflowRunStore(path);
  }
}
