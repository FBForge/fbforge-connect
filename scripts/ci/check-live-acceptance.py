"""Bind release approval to a full live run of the exact validated installer."""

import hashlib
import io
import json
import os
from pathlib import Path
import re
import zipfile

REPOSITORY = 'FBForge/fbforge-connect'
ARTIFACT = 'windows-live-acceptance'
REPORT = 'live-acceptance.json'
LIMIT = 16 * 1024


def require(value):
    if not value:
        raise RuntimeError('live_acceptance_evidence_invalid')


def record(env):
    require(env.get('GITHUB_REPOSITORY') == REPOSITORY)
    require(all(env.get(name) == 'false' for name in ['UI_ONLY', 'BASE_ONLY', 'REVIEW_ONLY', 'UI_PROBE']))
    require(env.get('LOCAL_SCANNER') == 'true')
    require(env.get('FBFORGE_UI_SOURCE_SHA') == env.get('GITHUB_SHA'))
    report = dict(repository=REPOSITORY, sourceCommit=env.get('FBFORGE_UI_SOURCE_SHA'),
                  validationRunId=env.get('FBFORGE_UI_VALIDATION_RUN'),
                  validationAttempt=int(env.get('FBFORGE_UI_VALIDATION_ATTEMPT', '0')),
                  validationArtifactId=env.get('FBFORGE_UI_VALIDATION_ARTIFACT_ID'),
                  validationArtifactDigest=env.get('FBFORGE_UI_VALIDATION_ARTIFACT_DIGEST'),
                  liveRunId=env.get('GITHUB_RUN_ID'), runAttempt=int(env.get('GITHUB_RUN_ATTEMPT', '0')),
                  installerSha256=env.get('FBFORGE_UI_INSTALLER_SHA256'), scope='full', localScanner=True)
    validate_report(report, env.get('GITHUB_SHA'), env.get('FBFORGE_UI_VALIDATION_RUN'), env.get('GITHUB_RUN_ID'))
    return report


def validate_report(report, commit, validation_id, live_id):
    require(set(report) == {'repository', 'sourceCommit', 'validationRunId', 'liveRunId',
                            'runAttempt', 'installerSha256', 'scope', 'localScanner',
                            'validationAttempt', 'validationArtifactId', 'validationArtifactDigest'})
    require(report['repository'] == REPOSITORY and report['sourceCommit'] == commit)
    require(bool(re.fullmatch(r'[a-f0-9]{40}', str(commit or ''))))
    for key, expected in [('validationRunId', validation_id), ('liveRunId', live_id)]:
        require(bool(re.fullmatch(r'[1-9][0-9]{0,18}', str(expected or ''))))
        require(report[key] == expected)
    require(report['scope'] == 'full' and report['localScanner'] is True)
    require(type(report['runAttempt']) is int and report['runAttempt'] >= 1)
    require(type(report['validationAttempt']) is int and report['validationAttempt'] >= 1)
    require(bool(re.fullmatch(r'[1-9][0-9]{0,18}', str(report['validationArtifactId'] or ''))))
    require(bool(re.fullmatch(r'sha256:[a-f0-9]{64}', str(report['validationArtifactDigest'] or ''))))
    require(bool(re.fullmatch(r'[a-f0-9]{64}', str(report['installerSha256'] or ''))))


def validate(run, report, commit, validation_id, live_id):
    validate_report(report, commit, validation_id, live_id)
    require(str(run.get('id')) == live_id and run.get('run_attempt') == report['runAttempt'])
    require(run.get('head_sha') == commit and run.get('head_repository', {}).get('full_name') == REPOSITORY)
    require(bool(re.fullmatch(r'(?:main|(?:release|fix)/[A-Za-z0-9._/-]+)', run.get('head_branch', ''))))
    require(run.get('path') == '.github/workflows/live-exchange.yml' and run.get('event') == 'workflow_dispatch')
    require(run.get('status') == 'completed' and run.get('conclusion') == 'success')


def read_report(blob, artifact):
    require(0 < len(blob) <= LIMIT and artifact.get('size_in_bytes') == len(blob))
    require(artifact.get('digest') == 'sha256:' + hashlib.sha256(blob).hexdigest())
    with zipfile.ZipFile(io.BytesIO(blob)) as archive:
        require(archive.namelist() == [REPORT])
        require(archive.getinfo(REPORT).file_size <= LIMIT)
        return json.loads(archive.read(REPORT))


def check(api, download, commit, validation_id, live_id):
    require(bool(re.fullmatch(r'[1-9][0-9]{0,18}', live_id)))
    base = f'repos/{REPOSITORY}/actions/runs/{live_id}'
    run = api(base)
    document = api(base + '/artifacts?per_page=100')
    require(document.get('total_count', 0) <= 100)
    artifacts = [a for a in document.get('artifacts', []) if a.get('name') == ARTIFACT]
    require(len(artifacts) == 1 and artifacts[0].get('expired') is False)
    artifact = artifacts[0]
    require(0 < artifact.get('size_in_bytes', 0) <= LIMIT and type(artifact.get('id')) is int)
    report = read_report(download(f"repos/{REPOSITORY}/actions/artifacts/{artifact['id']}/zip"), artifact)
    validate(run, report, commit, validation_id, live_id)
    validation_base = f'repos/{REPOSITORY}/actions/runs/{validation_id}'
    validation_run = api(validation_base)
    require(validation_run.get('head_sha') == commit and validation_run.get('run_attempt') == report['validationAttempt'])
    require(validation_run.get('status') == 'completed' and validation_run.get('conclusion') == 'success')
    validation_artifacts = api(validation_base + '/artifacts?per_page=100')
    require(validation_artifacts.get('total_count', 0) <= 100)
    matches = [a for a in validation_artifacts.get('artifacts', []) if a.get('name') == 'windows-alpha-unsigned-setup']
    require(len(matches) == 1 and matches[0].get('expired') is False)
    require(str(matches[0].get('id')) == report['validationArtifactId'] and matches[0].get('digest') == report['validationArtifactDigest'])


if __name__ == '__main__':
    # This step runs only after the actual harness completes successfully.
    target = Path(os.environ['RUNNER_TEMP']) / REPORT
    target.write_text(json.dumps(record(os.environ)) + '\n', encoding='utf-8')
    print('Full live acceptance evidence recorded without credentials or message content.')
