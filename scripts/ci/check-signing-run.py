"""Keep the signing runner behind an exact successful build and owner approval."""

import json
import os
import re
import subprocess
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

_spec = spec_from_file_location('live_acceptance', Path(__file__).with_name('check-live-acceptance.py'))
_live_acceptance = module_from_spec(_spec)
_spec.loader.exec_module(_live_acceptance)


REPOSITORY = "FBForge/fbforge-connect"


def require(value, reason):
    if not value:
        raise RuntimeError(reason)


def validate(run, jobs, environment, commit, branch):
    require(bool(re.fullmatch(r"[a-f0-9]{40}", commit)), "signing_commit_invalid")
    require(branch == "main", "signing_branch_denied")
    require(run.get("head_sha") == commit, "signing_build_commit_mismatch")
    validation_branch = run.get("head_branch", "")
    require(
        validation_branch == "main"
        or (bool(re.fullmatch(r"release/[0-9]+\.[0-9]+\.[0-9]+", validation_branch))
            and run.get("event") == "workflow_dispatch"),
        "signing_build_branch_mismatch",
    )
    require(run.get("head_repository", {}).get("full_name") == REPOSITORY, "signing_build_repository_mismatch")
    require(run.get("path") == ".github/workflows/windows.yml", "signing_build_workflow_mismatch")
    require(run.get("event") in ("push", "workflow_dispatch"), "signing_build_event_denied")
    require(run.get("status") == "completed" and run.get("conclusion") == "success", "signing_build_not_successful")
    windows = [job for job in jobs if job.get("name") == "windows"]
    require(len(windows) == 1 and windows[0].get("conclusion") == "success", "signing_windows_validation_missing")
    approvals = [rule for rule in environment.get("protection_rules", []) if rule.get("type") == "required_reviewers"]
    require(len(approvals) == 1, "signing_environment_approval_missing")
    reviewers = approvals[0].get("reviewers", [])
    require(
        len(reviewers) == 1
        and reviewers[0].get("type") == "User"
        and reviewers[0].get("reviewer", {}).get("login", "").lower() == "fbforge",
        "signing_environment_owner_required",
    )
    require(not approvals[0].get("prevent_self_review", False), "signing_owner_cannot_approve_own_run")


def validate_artifacts(document):
    require(document.get('total_count', 0) <= 100, 'signing_artifact_limit')
    for name in ['windows-alpha-unsigned-setup', 'windows-alpha-unsigned-offline-setup']:
        matches = [item for item in document.get('artifacts', []) if item.get('name') == name]
        require(len(matches) == 1 and not matches[0].get('expired', True), 'signing_installer_validation_missing')


def api(path):
    result = subprocess.run(["gh", "api", path], capture_output=True, text=True, check=False)
    require(result.returncode == 0, "signing_github_read_failed")
    return json.loads(result.stdout)


def download(path):
    result = subprocess.run(['gh', 'api', path], capture_output=True, check=False)
    require(result.returncode == 0, 'signing_github_read_failed')
    return result.stdout


def main():
    require(os.environ.get("GITHUB_REPOSITORY") == REPOSITORY, "signing_repository_denied")
    require(os.environ.get("GITHUB_EVENT_NAME") == "workflow_dispatch", "signing_event_denied")
    branch = os.environ.get("GITHUB_REF", "").removeprefix("refs/heads/")
    run_id = os.environ.get("VALIDATION_RUN", "")
    require(bool(re.fullmatch(r"[1-9][0-9]{0,18}", run_id)), "signing_run_id_invalid")
    acceptance_id = os.environ.get('ACCEPTANCE_RUN', '')
    require(bool(re.fullmatch(r'[1-9][0-9]{0,18}', acceptance_id)), 'signing_acceptance_run_id_invalid')
    run = api(f"repos/{REPOSITORY}/actions/runs/{run_id}")
    jobs = api(f"repos/{REPOSITORY}/actions/runs/{run_id}/jobs?filter=latest&per_page=100")
    require(jobs.get("total_count", 0) <= 100, "signing_job_limit")
    environment = api(f"repos/{REPOSITORY}/environments/windows-signing")
    validate(run, jobs["jobs"], environment, os.environ.get("GITHUB_SHA", ""), branch)
    validate_artifacts(api(f"repos/{REPOSITORY}/actions/runs/{run_id}/artifacts?per_page=100"))
    _live_acceptance.check(api, download, os.environ.get('GITHUB_SHA', ''), run_id, acceptance_id)
    print("Exact Windows validation, full live acceptance and signing approval policy verified.")


if __name__ == "__main__":
    main()
