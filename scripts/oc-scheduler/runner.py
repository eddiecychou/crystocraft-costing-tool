#!/usr/bin/env python3
"""Local OC job calendar. Polling is host-independent; never sends marketing.
Only completed periods are checkpointed. An OS lock prevents overlapping ticks.
"""
import argparse
from datetime import datetime, timedelta, timezone
import fcntl
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

HKT = timezone(timedelta(hours=8), 'HKT')
JOBS = {
    'email-hourly-sync': ('email-sync/hourly_sync.sh', 'hourly'),
    'email-rescan': ('email-sync/weekly_rescan.sh', 'weekly'),
    'whatsapp-auto-import': ('scripts/whatsapp-sync.sh', 'daily'),
}


def period(kind, now):
    if now.tzinfo is None:
        raise ValueError('An explicit timestamp offset is required')
    hk = now.astimezone(HKT)
    if kind == 'hourly':
        return hk.strftime('%Y-%m-%dT%H')
    # Most recent 03:00 HKT, including a single catch-up after sleep.
    day = (hk - timedelta(hours=3)).date()
    if kind == 'weekly':
        day -= timedelta(days=(day.weekday() + 1) % 7)  # Sunday
    elif kind != 'daily':
        raise ValueError('Unknown schedule')
    return day.isoformat()


def checkpoint(path, key, field='completed_period'):
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix='.checkpoint-')
    try:
        with os.fdopen(fd, 'w') as f:
            json.dump({field: key}, f)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


def busy_replies(repo, state_dir, now, execute, env):
    """Read new headers only. Full IMAP and archive writers remain serialized."""
    hourly = state_dir / 'email-hourly-sync.json'
    key = period('hourly', now)
    if not hourly.exists() or json.loads(hourly.read_text())['completed_period'] >= key:
        return 'busy'
    with (state_dir / 'email-replies.lock').open('a') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return 'busy'
        path = state_dir / 'email-replies.json'
        if path.exists() and json.loads(path.read_text())['completed_period'] >= key:
            return 'busy'
        result = execute([sys.executable, str(Path(repo) / 'email-sync/reply_only.py')],
                         env=env, check=False)
        if result.returncode:
            return 'failed'
        checkpoint(path, key)
        return 'replies-checked'


def tick(job, repo, state_dir, now, execute=subprocess.run, seed=False, source_root=None, legacy_whatsapp_timezone=None, force=False):
    script, kind = JOBS[job]
    state_dir = Path(state_dir)
    state_dir.mkdir(parents=True, exist_ok=True, mode=0o700)
    env = dict(os.environ, TZ='Asia/Hong_Kong')
    if source_root: env['OC_IMPORT_ROOT'] = str(source_root)
    if legacy_whatsapp_timezone: env['OC_IMPORT_LEGACY_WHATSAPP_TZ'] = legacy_whatsapp_timezone
    env['OC_IMPORT_HISTORY_DIR'] = str(state_dir.parent / 'import-history')
    # Hourly and weekly email jobs share IMAP UID state: never overlap them.
    resource = 'email' if job.startswith('email-') else 'whatsapp'
    with (state_dir / (resource + '.lock')).open('a') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            if job == 'email-hourly-sync' and not seed and not force:
                return busy_replies(repo, state_dir, now, execute, env)
            return 'busy'
        path = state_dir / (job + '.json')
        key = period(kind, now)
        if not path.exists():
            # First install establishes a baseline, never kicks off an import.
            checkpoint(path, key)
            return 'initialized'
        previous = json.loads(path.read_text())['completed_period']
        if seed or (previous >= key and not force):
            return 'not-due'  # includes backward clock correction
        # A partial PST pass is due again next Sunday. Never mark it complete.
        partial = state_dir / 'email-rescan-partial.json'
        if job == 'email-rescan' and not force and partial.exists():
            if json.loads(partial.read_text())['attempted_period'] >= key:
                return 'archive-pending'
        result = execute(['/bin/bash', str(Path(repo) / script)], env=env, check=False)
        if job == 'email-rescan' and result.returncode == 42:
            checkpoint(partial, key, 'attempted_period')
            return 'archive-pending'
        if result.returncode:
            return 'failed'  # retry next poll; original job remains idempotent
        checkpoint(path, key)
        if job == 'email-rescan':
            partial.unlink(missing_ok=True)
        return 'completed'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('job', choices=JOBS)
    parser.add_argument('--repo', required=True)
    parser.add_argument('--state-dir', required=True)
    parser.add_argument('--seed', action='store_true', help='Initialize only; never execute a job')
    parser.add_argument('--now', action='store_true', help='Explicit manual run, with the same shared locks and safe runtime')
    args = parser.parse_args()
    runtime_file = Path(args.state_dir).parent / 'runtime.json'
    runtime = json.loads(runtime_file.read_text()) if runtime_file.exists() else {}
    result = tick(args.job, runtime.get('runtime_root', args.repo), args.state_dir, datetime.now(timezone.utc), seed=args.seed, source_root=runtime.get('source_root'), legacy_whatsapp_timezone=runtime.get('legacy_whatsapp_timezone'), force=args.now)
    print(datetime.now(HKT).isoformat(timespec='seconds'), args.job, result)
    return 1 if result == 'failed' else 0


if __name__ == '__main__':
    raise SystemExit(main())
