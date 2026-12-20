
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { scanRepository } from "./scanner.js";

export function main(): import("./scanner.js").ScanResult {
  const result = scanRepository(process.cwd());

  console.log("=== DARKFORGE Issue Summary ===");
  console.log(`Files scanned: ${result.scannedFiles}`);
  console.log(`Total findings: ${result.totalIssues}`);

  const jsonReport = {
    project: "DARKFORGE",
    generatedAt: new Date().toISOString(),
    scannedFiles: result.scannedFiles,
    totalIssues: result.totalIssues,
    issues: result.issues
  };

  const textReport = [
    "=== DARKFORGE Issue Report ===",
    `Generated: ${jsonReport.generatedAt}`,
    `Files scanned: ${result.scannedFiles}`,
    `Total findings: ${result.totalIssues}`,
    "",
    ...result.issues.map(issue =>
      `[${issue.severity}] ${issue.type} - ${issue.file}:${issue.line}\n` +
      `Message: ${issue.message}\n` +
      `Evidence: ${issue.evidence}\n` +
      `Reason: ${issue.reason}\n` +
      `Suggestion: ${issue.suggestedFix ?? "None"}`
    )
  ].join("\n\n");

  writeFileSync("darkforge-report.json", JSON.stringify(jsonReport, null, 2));
  writeFileSync("darkforge-report.txt", textReport);

  console.log("JSON report saved: darkforge-report.json");
  console.log("Text report saved: darkforge-report.txt");

  if (result.totalIssues === 0) {
    console.log("DARKFORGE: No TODO, FIXME, or potential duplicate-block findings.");
  }

  return result;
}

// Run only when this file is executed directly, not when imported by SCOUT.
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const result = main();

  if (result.totalIssues > 0) {
    process.exitCode = 1;
  }
}
