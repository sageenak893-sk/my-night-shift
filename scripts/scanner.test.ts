import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { scanRepository } from "./scanner.js";

const root = mkdtempSync(join(tmpdir(), "darkforge-scanner-"));

try {
  mkdirSync(join(root, "src"), { recursive: true });
  mkdirSync(join(root, "node_modules", "ignored"), { recursive: true });
  mkdirSync(join(root, ".git"), { recursive: true });
  mkdirSync(join(root, ".omega"), { recursive: true });
  mkdirSync(join(root, "dist"), { recursive: true });
  mkdirSync(join(root, "build"), { recursive: true });
  mkdirSync(join(root, "coverage"), { recursive: true });
  mkdirSync(join(root, "scripts"), { recursive: true });

  writeFileSync(
    join(root, "src", "comments.ts"),
    [
      "// TODO: finish the retry policy",
      "export const ready = true;",
      "/* FIXME: validate external response */",
      "export const count = 3;"
    ].join("\n"),
    "utf8"
  );

  const repeated = [
    "const firstValue = calculateFirst(input);",
    "const secondValue = calculateSecond(input);",
    "const thirdValue = calculateThird(input);",
    "const fourthValue = calculateFourth(input);"
  ];
  writeFileSync(
    join(root, "src", "duplicates.ts"),
    [...repeated, "const separator = true;", ...repeated].join("\n"),
    "utf8"
  );

  for (const directory of [
    "node_modules/ignored", ".git", ".omega", "dist", "build", "coverage"
  ]) {
    writeFileSync(join(root, directory, "ignored.ts"), "// TODO: ignored\n");
  }
  writeFileSync(join(root, "src", "ignored.js"), "// TODO: JavaScript is not scanned\n");
  writeFileSync(join(root, "scripts", "scanner.ts"), "// TODO: scanner excludes itself\n");

  const result = scanRepository(root);

  assert.equal(result.scannedFiles, 2, "Only the two eligible TypeScript files should be scanned");
  assert.equal(result.totalIssues, 3, "Expected TODO, FIXME and one duplicate finding");

  const [fixme, todo, duplicate] = result.issues;
  assert.equal(fixme.type, "FIXME");
  assert.equal(fixme.severity, "High");
  assert.equal(fixme.priority, 1);
  assert.equal(fixme.line, 3);
  assert.match(fixme.suggestedFix ?? "", /Investigate/);

  assert.equal(todo.type, "TODO");
  assert.equal(todo.severity, "Medium");
  assert.equal(todo.priority, 2);
  assert.equal(todo.line, 1);
  assert.match(todo.reason, /unfinished/i);

  assert.equal(duplicate.type, "duplicate");
  assert.equal(duplicate.severity, "Medium");
  assert.equal(duplicate.priority, 3);
  assert.equal(duplicate.line, 6);
  assert.match(duplicate.message, /first occurrence at line 1/);
  assert.equal(duplicate.evidence.split("\n").length, 4);

  const emptyRoot = join(root, "empty");
  mkdirSync(emptyRoot);
  const empty = scanRepository(emptyRoot);
  assert.deepEqual(empty, { scannedFiles: 0, totalIssues: 0, issues: [] });

  console.log("All DARKFORGE SCANNER tests passed.");
} finally {
  rmSync(root, { recursive: true, force: true });
}
