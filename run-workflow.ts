import { scaffoldTools } from "./tools.js";
import fs from "fs";

// Find tools by name from the scaffoldTools array
function getTool(name: string) {
  const found = scaffoldTools.find(t => t.name === name);
  if (!found) throw new Error(`Tool '${name}' not found in scaffoldTools`);
  return found;
}

// Load workflow config
const workflowPath = "./omega.workflow.json";
const config = JSON.parse(fs.readFileSync(workflowPath, "utf8"));

// Locate SCOUT and FIXER tool node configs
const scoutNode = config.nodes.find((n: any) => n.id?.toLowerCase() === "scout");
const fixerNode = config.nodes.find((n: any) => n.id?.toLowerCase() === "fixer");
if (!scoutNode || !fixerNode) throw new Error("SCOUT or FIXER node missing from workflow.");

// Get the tool executors
const scout = getTool(scoutNode.config.tool);
const fixer = getTool(fixerNode.config.tool);

(async function main() {
  // 1. Run SCOUT
  console.log("== Running DARKFORGE SCOUT ==");
  const scoutOutput = await scout.execute({}, { /* context stub */ });
  if (!scoutOutput.issues || !Array.isArray(scoutOutput.issues)) {
    throw new Error("SCOUT did not produce an issues array");
  }
  console.log("SCOUT issues found:", scoutOutput.issues.length);

  // 2. Require explicit approval
  const approvalArg = process.argv.find(arg => arg.startsWith("--approval="));
  if (!approvalArg) {
    console.error("ERROR: Approval argument missing. Usage: node run-workflow.js --approval=true|false");
    process.exit(1);
  }
  const approval = approvalArg.split("=")[1] === "true";
  if (!approval) {
    console.error("ERROR: Approval must be explicitly true to run FIXER. Halting.");
    process.exit(1);
  }

  // 3. Run FIXER
  console.log("== Running DARKFORGE FIXER ==");
  const fixerInput = {
    issues: scoutOutput.issues,
    approval,
  };
  const fixerOutput = await fixer.execute(fixerInput, { /* context stub */ });
  console.log("FIXER result:", fixerOutput);
})().catch(error => {
  console.error('DARKFORGE workflow failed:', error);
  process.exitCode = 1;
});
