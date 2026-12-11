import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

test(
  'Windows CI passes the complete journal-test arguments through PowerShell to Maven',
  { skip: process.platform !== 'win32' },
  (t) => {
    const workflow = readFileSync(new URL('../.github/workflows/checks.yml', import.meta.url), 'utf8');
    const command = workflow.match(/run: (\.\\mvnw\.cmd[^\r\n]*DestinationJournalContractTest[^\r\n]*)/)?.[1];
    assert.ok(command, 'The actual Windows journal-test invocation must be present');
    const directory = mkdtempSync(join(tmpdir(), 'fbforge-maven-arguments-'));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const capture = join(directory, 'arguments.cjs');
    writeFileSync(capture, 'process.stdout.write(JSON.stringify(process.argv.slice(2)));\n');
    writeFileSync(join(directory, 'mvnw.cmd'), `@echo off\r\n"${process.execPath}" "${capture}" %*\r\n`);
    let testedShells = 0;
    for (const shell of ['pwsh', 'powershell.exe']) {
      const result = spawnSync(shell, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', command], {
        cwd: directory,
        encoding: 'utf8',
        timeout: 15000,
        windowsHide: true,
      });
      if (result.error?.code === 'ENOENT') continue;
      assert.ifError(result.error);
      assert.equal(result.status, 0, `${shell}: ${result.stderr}`);
      assert.deepEqual(
        JSON.parse(result.stdout.trim()),
        [
          '--batch-mode',
          '-pl',
          'host',
          '-am',
          '-Dtest=DestinationJournalContractTest',
          '-Dsurefire.failIfNoSpecifiedTests=false',
          'test',
        ],
        `${shell} must preserve each complete Maven argument`,
      );
      testedShells++;
    }
    assert.ok(testedShells > 0, 'At least one installed Windows PowerShell must run the regression');
  },
);
