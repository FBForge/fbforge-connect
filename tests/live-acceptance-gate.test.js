import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('release evidence requires the full successful live run and its exact validated installer', () => {
  const source = fileURLToPath(new URL('../scripts/ci/check-live-acceptance.py', import.meta.url));
  const program = `
import copy, hashlib, importlib.util, io, json, sys, zipfile
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('live_gate', sys.argv[1])
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
commit = 'a' * 40
env = dict(GITHUB_REPOSITORY=m.REPOSITORY, GITHUB_SHA=commit, GITHUB_RUN_ID='200',
    GITHUB_RUN_ATTEMPT='1', FBFORGE_UI_SOURCE_SHA=commit, FBFORGE_UI_VALIDATION_RUN='100',
    FBFORGE_UI_VALIDATION_ATTEMPT='1', FBFORGE_UI_VALIDATION_ARTIFACT_ID='50',
    FBFORGE_UI_VALIDATION_ARTIFACT_DIGEST='sha256:'+'c'*64,
    FBFORGE_UI_INSTALLER_SHA256='b' * 64, UI_ONLY='false', BASE_ONLY='false',
    REVIEW_ONLY='false', UI_PROBE='false', LOCAL_SCANNER='true')
report = m.record(env)
run = dict(id=200, run_attempt=1, head_sha=commit, head_branch='release/0.4.0',
    head_repository=dict(full_name=m.REPOSITORY), event='workflow_dispatch',
    path='.github/workflows/live-exchange.yml', status='completed', conclusion='success')
m.validate(run, report, commit, '100', '200')
def rejected(fn):
    try: fn()
    except (RuntimeError, ValueError, zipfile.BadZipFile): return
    raise AssertionError('unsafe live evidence accepted')
for key, value in [('head_sha','c'*40), ('head_repository',dict(full_name='outsider/fork')),
    ('event','push'), ('path','.github/workflows/windows.yml'), ('status','in_progress'),
    ('conclusion','failure'), ('id',201), ('run_attempt',2), ('head_branch','untrusted')]:
    rejected(lambda: m.validate(dict(run, **{key:value}), report, commit, '100', '200'))
for key, value in [('sourceCommit','c'*40), ('validationRunId','101'), ('liveRunId','201'),
    ('scope','base'), ('localScanner',False), ('installerSha256','invalid'), ('runAttempt',2),
    ('repository','outsider/fork')]:
    rejected(lambda: m.validate(run, dict(report, **{key:value}), commit, '100', '200'))
for key, value in [('UI_ONLY','true'), ('BASE_ONLY','true'), ('REVIEW_ONLY','true'),
    ('UI_PROBE','true'), ('LOCAL_SCANNER','false'), ('FBFORGE_UI_SOURCE_SHA','c'*40),
    ('FBFORGE_UI_VALIDATION_RUN',''), ('FBFORGE_UI_INSTALLER_SHA256','invalid')]:
    rejected(lambda: m.record(dict(env, **{key:value})))
rejected(lambda: m.validate(run, dict(report, unexpected='value'), commit, '100', '200'))
def archive(value=report, name='live-acceptance.json', extra=False):
    out = io.BytesIO()
    with zipfile.ZipFile(out,'w') as z:
        z.writestr(name,json.dumps(value))
        if extra: z.writestr('unexpected.json','{}')
    return out.getvalue()
blob = archive()
artifact = dict(digest='sha256:'+hashlib.sha256(blob).hexdigest(), size_in_bytes=len(blob))
assert m.read_report(blob, artifact) == report
artifact.update(id=9, name=m.ARTIFACT, expired=False)
def api(path):
    if '/runs/100/artifacts?' in path: return dict(total_count=1, artifacts=[validation_artifact])
    if path.endswith('/100'): return validation_run
    if '/artifacts?' in path: return dict(total_count=1, artifacts=[artifact])
    return run
validation_run = dict(run, id=100)
validation_artifact = dict(id=50, name='windows-alpha-unsigned-setup', expired=False, digest='sha256:'+'c'*64)
def download(path):
    assert path == 'repos/'+m.REPOSITORY+'/actions/artifacts/9/zip'
    return blob
m.check(api, download, commit, '100', '200')
validation_run['run_attempt'] = 2
rejected(lambda: m.check(api, download, commit, '100', '200'))
validation_run['run_attempt'] = 1
for key, value in [('id',51), ('digest','sha256:'+'d'*64), ('expired',True)]:
    previous = validation_artifact[key]
    validation_artifact[key] = value
    rejected(lambda: m.check(api, download, commit, '100', '200'))
    validation_artifact[key] = previous
artifact['expired'] = True
rejected(lambda: m.check(api, download, commit, '100', '200'))
artifact['expired'] = False
rejected(lambda: m.check(lambda path: dict(total_count=101, artifacts=[artifact]), download, commit, '100', '200'))
rejected(lambda: m.check(lambda path: dict(total_count=2, artifacts=[artifact,artifact]), download, commit, '100', '200'))
rejected(lambda: m.read_report(blob, dict(artifact,digest='sha256:'+'0'*64)))
rejected(lambda: m.read_report(blob, dict(artifact,size_in_bytes=0)))
for invalid in [archive(name='../live-acceptance.json'), archive(extra=True), b'not a zip']:
    rejected(lambda: m.read_report(invalid, dict(size_in_bytes=len(invalid),
        digest='sha256:'+hashlib.sha256(invalid).hexdigest())))
print('full live acceptance gate passed')
`;
  const output = execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['-c', program, source], {
    encoding: 'utf8',
    timeout: 10000,
  });
  assert.match(output, /full live acceptance gate passed/);
});
