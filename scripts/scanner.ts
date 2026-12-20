import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname, relative } from "node:path";

export type Severity = "Critical" | "High" | "Medium" | "Low";
export type IssueType = "TODO" | "FIXME" | "duplicate";

export interface Issue {
  file: string;
  line: number;
  type: IssueType;
  message: string;
  evidence: string;
  severity: Severity;
  priority: number;
  reason: string;
  suggestedFix?: string;
}

export interface ScanResult {
  scannedFiles: number;
  totalIssues: number;
  issues: Issue[];
}

const EXCLUDED_DIRS = new Set([
  "node_modules", ".git", ".omega", "dist", "build", "coverage"
]);

function listSourceFiles(root: string, dir: string): string[] {
  let files: string[] = [];

  for (const entry of readdirSync(dir)) {
    if (EXCLUDED_DIRS.has(entry)) continue;

    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);

    if (stat.isDirectory()) {
      files = files.concat(listSourceFiles(root, fullPath));
    } else if (extname(entry) === ".ts") {
      const path = relative(root, fullPath).replace(/\\/g, "/");

      if (path !== "scripts/scanner.ts" && path !== "scripts/scan-repo.ts") {
        files.push(fullPath);
      }
    }
  }

  return files;
}

function classifyIssue(type: IssueType): Pick<Issue, "severity" | "priority" | "reason" | "suggestedFix"> {
  switch (type) {
    case "TODO":
      return {
        severity: "Medium",
        priority: 2,
        reason: "A comment indicates unfinished work.",
        suggestedFix: "Complete the task or remove the outdated TODO."
      };
    case "FIXME":
      return {
        severity: "High",
        priority: 1,
        reason: "A comment identifies code that may need correction.",
        suggestedFix: "Investigate and fix the underlying problem."
      };
    case "duplicate":
      return {
        severity: "Medium",
        priority: 3,
        reason: "A repeated executable code block may indicate duplicated logic.",
        suggestedFix: "Review both blocks and consider extracting shared logic."
      };
  }
}

function normalizeCodeLine(line: string): string {
  return line.trim().replace(/\s+/g, " ");
}

function isUsefulCodeLine(line: string): boolean {
  const value = normalizeCodeLine(line);

  if (value.length < 12) return false;
  if (/^(import|export|title:|description:|readOnly:|destructive:|idempotent:|risk:|approval:|evidence:|provenance:|mode:|reason:|required:|kinds:|maxPreviewChars:|source:|kind:)(?=\s|$)/.test(value)) return false;
  if (/^(\/\/|\/\*|\*|\*\/)/.test(value)) return false;
  if (/^[{}()[\],;]+$/.test(value)) return false;

  return true;
}

function findDuplicateBlocks(file: string, lines: string[]): Issue[] {
  const issues: Issue[] = [];
  const seen = new Map<string, number>();
  const blockSize = 4;

  for (let i = 0; i <= lines.length - blockSize; i++) {
    const block = lines.slice(i, i + blockSize);
    if (!block.every(isUsefulCodeLine)) continue;

    const fingerprint = block.map(normalizeCodeLine).join("\n");
    const firstLine = seen.get(fingerprint);

    if (firstLine === undefined) {
      seen.set(fingerprint, i);
      continue;
    }

    issues.push({
      file,
      line: i + 1,
      type: "duplicate",
      message: `Potential repeated ${blockSize}-line code block (first occurrence at line ${firstLine + 1}).`,
      evidence: block.join("\n"),
      ...classifyIssue("duplicate")
    });

    i += blockSize - 1;
  }

  return issues;
}

function scanFile(root: string, file: string): Issue[] {
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  const issues: Issue[] = [];
  const relativePath = relative(root, file).replace(/\\/g, "/");

  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^\s*(?:\/\/|\/\*|\*|\#)\s*(TODO|FIXME)\b/i);
    if (!match) continue;

    const type = match[1].toUpperCase() as "TODO" | "FIXME";

    issues.push({
      file: relativePath,
      line: i + 1,
      type,
      message: `${type} comment found`,
      evidence: lines[i].trim(),
      ...classifyIssue(type)
    });
  }

  return issues.concat(findDuplicateBlocks(relativePath, lines));
}

export function scanRepository(root = "."): ScanResult {
  const files = listSourceFiles(root, root);
  const issues: Issue[] = [];

  for (const file of files) {
    issues.push(...scanFile(root, file));
  }

  issues.sort((a, b) =>
    a.priority - b.priority ||
    a.file.localeCompare(b.file) ||
    a.line - b.line
  );

  return {
    scannedFiles: files.length,
    totalIssues: issues.length,
    issues
  };
}