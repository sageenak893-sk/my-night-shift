
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import os from 'node:os';

import type { Issue } from './scanner.js';
import type { FixerInput, FixerOutput } from './darkforge-fixer.js';
import runFixer from './darkforge-fixer.js';

const DUMMY_ISSUES: Issue[] = [
  {
    file: 'a.ts',
    line: 1,
    type: 'TODO',
    message: 'A TODO',
    evidence: '// TODO: something',
    severity: 'Medium',
    priority: 2,
    reason: 'Unfinished',
    suggestedFix: 'Fill it in'
  },
  {
    file: 'b.ts',
    line: 2,
    type: 'FIXME',
    message: 'A FIXME',
    evidence: '// FIXME: bug',
    severity: 'High',
    priority: 1,
    reason: 'Potential bug',
    suggestedFix: 'Fix it'
  },
  {
    file: 'c.ts',
    line: 3,
    type: 'duplicate',
    message: 'Duplicate',
    evidence: 'let x=1;',
    severity: 'Medium',
    priority: 3,
    reason: 'Copy',
    suggestedFix: 'Deduplicate'
  }
];

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error('ASSERT: ' + message);
  }
}

async function runFixerTest(input: FixerInput): Promise<FixerOutput> {
  return runFixer(input);
}

async function main(): Promise<void> {
  const originalCwd = process.cwd();
  const tempDir = mkdtempSync(join(os.tmpdir(), 'darkforge-fixer-test-'));

  try {
    process.chdir(tempDir);

    // Create isolated synthetic source files.
    writeFileSync('a.ts', '// TODO: something\n');
    writeFileSync('b.ts', '// FIXME: bug\n');
    writeFileSync('c.ts', 'let x=1;\n');

    // 1. Suggestion-only behavior without approval.
    const noApproval = await runFixerTest({
      issues: DUMMY_ISSUES,
      approval: false,
      runId: 'no-approval'
    });

    assert(noApproval.proposedFixes.length === 3, 'Should produce 3 suggestions');
    assert(
      noApproval.proposedFixes.every(fix => fix.status === 'suggested'),
      'All suggestions should have suggested status'
    );
    assert(noApproval.fixedIssues.length === 0, 'No fixes should be applied without approval');

    // 2. Approval must not apply unsupported fixes.
    const withApproval = await runFixerTest({
      issues: DUMMY_ISSUES,
      approval: true,
      runId: 'with-approval'
    });

    assert(withApproval.proposedFixes.length === 3, 'Should retain 3 suggestions');
    assert(withApproval.fixedIssues.length === 3, 'Should report 3 unsupported fixes');
    assert(
      withApproval.fixedIssues.every(fix => fix.status === 'skipped_unsupported'),
      'Unsupported fixes must never be applied'
    );
    assert(withApproval.changedFiles.length === 0, 'No files should be changed');

    // 3. Confirm all synthetic source files remain unchanged.
    assert(
      readFileSync('a.ts', 'utf-8') === '// TODO: something\n',
      'a.ts should remain unchanged'
    );
    assert(
      readFileSync('b.ts', 'utf-8') === '// FIXME: bug\n',
      'b.ts should remain unchanged'
    );
    assert(
      readFileSync('c.ts', 'utf-8') === 'let x=1;\n',
      'c.ts should remain unchanged'
    );

    // 4. Missing checkpoint: a new run should complete successfully.
    const firstRun = await runFixerTest({
      issues: DUMMY_ISSUES,
      approval: false,
      runId: 'missing-checkpoint'
    });

    assert(existsSync(firstRun.reportPath), 'FIXER report should be created');

    // 5. Corrupted checkpoint should be rejected.
    await runFixerTest({
      issues: DUMMY_ISSUES,
      approval: false,
      runId: 'corrupt-checkpoint'
    });

    const checkpointPath = join(
      'runs',
      'corrupt-checkpoint',
      '.checkpoint.json'
    );

    writeFileSync(checkpointPath, '{ broken: }');

    let corruptionRejected = false;

    try {
      await runFixerTest({
        issues: DUMMY_ISSUES,
        approval: false,
        runId: 'corrupt-checkpoint'
      });
    } catch (error) {
      corruptionRejected = error instanceof SyntaxError;
    }

    assert(corruptionRejected, 'Corrupted checkpoint should be rejected');

    // 6. Completed checkpoint should return the saved report.
    const recoveryFirst = await runFixerTest({
      issues: DUMMY_ISSUES,
      approval: false,
      runId: 'recovery-checkpoint'
    });

    const recoverySecond = await runFixerTest({
      issues: DUMMY_ISSUES,
      approval: false,
      runId: 'recovery-checkpoint'
    });

    assert(
      JSON.stringify(recoveryFirst.proposedFixes) ===
      JSON.stringify(recoverySecond.proposedFixes),
      'Recovery should preserve proposed fixes'
    );

    assert(
      JSON.stringify(recoveryFirst.fixedIssues) ===
      JSON.stringify(recoverySecond.fixedIssues),
      'Recovery should preserve fixed issue results'
    );

    assert(
      recoveryFirst.timestamp === recoverySecond.timestamp,
      'Recovery should preserve the original timestamp'
    );

    console.log('All DARKFORGE FIXER tests passed.');
  } finally {
    process.chdir(originalCwd);
    rmSync(tempDir, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error('DARKFORGE FIXER tests failed:', error);
  process.exitCode = 1;
});
