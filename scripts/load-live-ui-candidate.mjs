// CI-only: select an independently validated installer for real desktop UI tests.
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, appendFile, stat } from 'node:fs/promises';
import { join, basename } from 'node:path';
import { createHash } from 'node:crypto';

const requireCheck = (value, code) => {
  if (!value) throw new Error(code);
};
const repository = 'FBForge/fbforge-connect';
function validationArtifact(runId) {
  const document = JSON.parse(
    execFileSync('gh', ['api', `repos/${repository}/actions/runs/${runId}/artifacts?per_page=100`]),
  );
  const artifacts = document.artifacts.filter((item) => item.name === 'windows-alpha-unsigned-setup');
  requireCheck(document.total_count <= 100 && artifacts.length === 1, 'ui_validation_artifact_invalid');
  const artifact = artifacts[0];
  requireCheck(
    artifact.expired === false &&
      Number.isSafeInteger(artifact.id) &&
      /^sha256:[a-f0-9]{64}$/.test(artifact.digest),
    'ui_validation_artifact_invalid',
  );
  return artifact;
}
try {
  requireCheck(process.env.GITHUB_REPOSITORY === repository, 'ui_repository_denied');
  requireCheck(process.env.GITHUB_EVENT_NAME === 'workflow_dispatch', 'ui_event_denied');
  const runId = process.env.UI_VALIDATION_RUN;
  requireCheck(/^[1-9][0-9]{0,18}$/.test(runId || ''), 'ui_validation_run_invalid');
  const run = JSON.parse(execFileSync('gh', ['api', `repos/${repository}/actions/runs/${runId}`]));
  requireCheck(
    run.status === 'completed' &&
      run.conclusion === 'success' &&
      run.path === '.github/workflows/windows.yml' &&
      run.head_repository?.full_name === repository &&
      (run.head_branch === 'main' ||
        run.head_branch === 'feature/local-scanner-0.3.0' ||
        /^(?:release|fix)\/[A-Za-z0-9._/-]+$/.test(run.head_branch)),
    'ui_validation_not_trusted',
  );
  const artifact = validationArtifact(runId);
  const directory = await mkdtemp(join(process.env.RUNNER_TEMP, 'fbforge-ui-candidate-'));
  execFileSync(
    'gh',
    [
      'run',
      'download',
      runId,
      '--repo',
      repository,
      '--name',
      'windows-alpha-unsigned-setup',
      '--dir',
      directory,
    ],
    { stdio: 'pipe' },
  );
  const manifest = JSON.parse(
    (await readFile(join(directory, 'build-info.json'), 'utf8')).replace(/^\uFEFF/, ''),
  );
  const version = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).version;
  requireCheck(
    manifest.repository === repository &&
      manifest.application === 'FBForge Connect' &&
      manifest.platform === 'windows-x64' &&
      manifest.version === version &&
      manifest.commit === run.head_sha &&
      String(manifest.runId) === runId &&
      manifest.installer === basename(manifest.installer) &&
      manifest.installer === `FBForge Connect_${version}_x64-setup.exe` &&
      manifest.signing === 'unsigned',
    'ui_manifest_invalid',
  );
  const installer = join(directory, manifest.installer);
  const size = (await stat(installer)).size;
  requireCheck(size > 0 && size <= 512 * 1024 * 1024, 'ui_installer_size_invalid');
  const bytes = await readFile(installer);
  requireCheck(
    bytes.length === manifest.bytes && createHash('sha256').update(bytes).digest('hex') === manifest.sha256,
    'ui_installer_digest_mismatch',
  );
  const currentArtifact = validationArtifact(runId);
  const currentRun = JSON.parse(execFileSync('gh', ['api', `repos/${repository}/actions/runs/${runId}`]));
  requireCheck(
    currentArtifact.id === artifact.id &&
      currentArtifact.digest === artifact.digest &&
      Number.isSafeInteger(run.run_attempt) &&
      run.run_attempt >= 1 &&
      currentRun.run_attempt === run.run_attempt &&
      currentRun.status === 'completed' &&
      currentRun.conclusion === 'success',
    'ui_validation_changed_during_download',
  );
  await appendFile(
    process.env.GITHUB_ENV,
    `FBFORGE_UI_INSTALLER=${installer}\nFBFORGE_UI_SOURCE_SHA=${run.head_sha}\nFBFORGE_UI_VERSION=${version}\nFBFORGE_UI_VALIDATION_RUN=${runId}\nFBFORGE_UI_INSTALLER_SHA256=${manifest.sha256}\nFBFORGE_UI_VALIDATION_ATTEMPT=${run.run_attempt}\nFBFORGE_UI_VALIDATION_ARTIFACT_ID=${artifact.id}\nFBFORGE_UI_VALIDATION_ARTIFACT_DIGEST=${artifact.digest}\n`,
  );
  console.log(`Real desktop UI candidate: validated run ${runId}, source ${run.head_sha}`);
} catch (error) {
  console.error(/^[a-z_]+$/.test(error.message) ? error.message : 'ui_candidate_load_failed');
  process.exitCode = 1;
}
