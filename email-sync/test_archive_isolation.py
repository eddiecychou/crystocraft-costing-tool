"""Fictional messages only. No mailbox, PST or Firestore connection."""
import fcntl
from datetime import datetime, timedelta, timezone
from pathlib import Path
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts/oc-scheduler'))
import runner
import reply_only
from test_draft_replies import FakeStore, reply
with patch.dict(sys.modules, {'pypff': Mock()}):
    import archive_import as archive


class ArchiveIsolation(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.state = Path(tmp.name)
        self.now = datetime(2026, 12, 21, 12, tzinfo=timezone.utc)
        self.job = 'email-rescan'
        self.run_job = Mock(return_value=SimpleNamespace(returncode=0))
        self.tick(self.now - timedelta(days=7))
        self.tick(self.now - timedelta(hours=1), 'email-hourly-sync')

    def tick(self, now, job=None):
        return runner.tick(job or self.job, '/fictional', self.state, now,
                           execute=self.run_job, source_root='/fake')

    def test_real_weekly_wrapper_propagates_partial_and_preserves_hard_failure(self):
        scripts = self.state / 'email-sync'
        scripts.mkdir()
        wrapper = scripts / 'weekly_rescan.sh'
        source = Path(__file__).with_name(wrapper.name).read_text()
        wrapper.write_text('\n'.join('PYTHON="' + sys.executable + '"' if line.startswith('PYTHON=')
                                     else line for line in source.splitlines()))
        (scripts / 'sync.py').write_text('raise SystemExit(0)')
        (scripts / 'archive_import.py').write_text('raise SystemExit(42)')
        self.assertEqual(runner.tick(self.job, self.state, self.state, self.now), 'archive-pending')
        next_week = self.now + timedelta(days=7)
        (scripts / 'sync.py').write_text('raise SystemExit(1)')
        self.assertEqual(runner.tick(self.job, self.state, self.state, next_week), 'failed')
        (scripts / 'sync.py').write_text('raise SystemExit(0)')
        (scripts / 'archive_import.py').write_text('raise SystemExit(0)')
        self.assertEqual(runner.tick(self.job, self.state, self.state, next_week), 'completed')

    def test_archive_main_returns_partial_for_pending_folders(self):
        with patch.object(sys, 'argv', ['archive_import.py', '--all', '--rescan']), \
             patch.object(archive, 'load_env', return_value=dict(ADMIN_EMAIL='qa', ADMIN_PASSWORD='qa', FIREBASE_PROJECT_ID='qa')), \
             patch.object(archive, 'sign_in'), patch.object(archive, 'Firestore'), \
             patch.object(archive, 'load_customer_index', return_value={}), \
             patch.object(archive, 'load_marketing_contact_index', return_value={}), \
             patch.object(archive, 'load_archive_state', return_value={'pending_pst': {'pst:eddie:one': 306}}), \
             patch.object(archive, 'process_mbox'), patch.object(archive, 'process_pst') as scan, \
             patch('builtins.print'), self.assertRaises(SystemExit) as result:
            archive.main()
        self.assertEqual(result.exception.code, 42)
        self.assertEqual([c.args[0] for c in scan.call_args_list], ['eddie', 'sales'])

    def test_partial_pass_does_not_repeat_or_checkpoint_success(self):
        prior = (self.state / 'email-rescan.json').read_text()
        self.run_job.return_value.returncode = 42
        self.assertEqual(self.tick(self.now), 'archive-pending')
        self.assertEqual(self.tick(self.now + timedelta(days=1)), 'archive-pending')
        self.assertEqual(self.run_job.call_count, 1)
        self.assertEqual((self.state / 'email-rescan.json').read_text(), prior)
        self.run_job.return_value.returncode = 0
        self.assertEqual(self.tick(self.now, 'email-hourly-sync'), 'completed')
        self.assertEqual(self.tick(self.now + timedelta(days=7)), 'completed')
        self.assertFalse((self.state / 'email-rescan-partial.json').exists())

    def test_hourly_reply_check_during_weekly_lock_retries_and_leaves_full_sync_due(self):
        hourly = 'email-hourly-sync'
        with (self.state / 'email.lock').open('a') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            self.run_job.return_value.returncode = 1
            self.assertEqual(self.tick(self.now, hourly), 'failed')
            self.run_job.return_value.returncode = 0
            self.assertEqual(self.tick(self.now, hourly), 'replies-checked')
            self.assertEqual(self.run_job.call_args.args[0][-1], '/fictional/email-sync/reply_only.py')
            self.assertEqual(self.run_job.call_args.kwargs['env']['OC_IMPORT_ROOT'], '/fake')
            self.assertEqual(self.tick(self.now, hourly), 'busy')
            self.assertEqual(self.run_job.call_count, 2)
            self.assertEqual(self.tick(self.now + timedelta(hours=1), hourly), 'replies-checked')
        self.assertEqual(self.tick(self.now, hourly), 'completed')

    def test_cc_reply_during_scan_ignores_auto_and_duplicate(self):
        mail = Mock()
        mail.select.return_value = ('OK', [])
        auto = reply(minute=18)
        auto['Auto-Submitted'] = 'auto-generated'
        mail.uid.side_effect = [('OK', [b'10 11 12']),
                                ('OK', [(b'a', auto.as_bytes()), (b'b', reply().as_bytes())])]
        headers = list(reply_only.new_headers(mail, 10))
        mail.select.assert_called_once_with('INBOX', readonly=True)
        mail.uid.assert_called_with('fetch', b'11,12', '(BODY.PEEK[HEADER])')
        store = FakeStore()
        self.assertEqual(reply_only.record_replies(store, headers), 1)
        self.assertEqual(store.fields['emailReplyRecipient']['stringValue'], 'CC')
        self.assertIn('02:39:', store.fields['repliedAt']['timestampValue'])
        self.assertEqual(reply_only.record_replies(store, headers), 0)

    def test_incomplete_fetch_fails(self):
        mail = Mock()
        mail.select.return_value = ('OK', [])
        mail.uid.side_effect = [('OK', [b'11 12']), ('OK', [(b'a', b'')])]
        with self.assertRaises(RuntimeError):
            list(reply_only.new_headers(mail, 10))

    def test_unreadable_folder_continues_then_recovers(self):
        def folder(name, count):
            f = Mock()
            f.get_name.return_value = name
            f.get_number_of_sub_messages.return_value = count
            f.get_number_of_sub_folders.return_value = 0
            return f
        first, second = folder('one', 307), folder('two', 1)
        first.get_sub_message.side_effect = [OSError()] * 305 + [None, 'readable']
        second.get_sub_message.return_value = 'later'
        root = archive.pypff.file.return_value.get_root_folder.return_value
        root.get_number_of_sub_folders.return_value = 2
        root.get_sub_folder.side_effect = [first, second] * 3
        with patch.object(archive, 'HERE', str(self.state)), \
             patch.dict(archive.PST_FILES, {'eddie': __file__}), \
             patch.object(archive, 'pst_to_email_message', lambda m: m), \
             patch.object(archive, 'match_and_upsert') as save:
            archive.process_pst('eddie', None, {}, {'done': []}, Mock(), rescan=True)
            self.assertEqual([c.args[2] for c in save.call_args_list], [['readable'], ['later']])
            state = archive.load_archive_state()
            self.assertEqual(state['pending_pst'], {'pst:eddie:one': 306})
            self.assertEqual(state['done'], ['pst:eddie:two'])
            first.get_sub_message.side_effect = None
            first.get_sub_message.return_value = 'ok'
            save.side_effect = RuntimeError('write failed')
            with self.assertRaises(RuntimeError):
                archive.process_pst('eddie', None, {}, state, Mock())
            self.assertEqual(archive.load_archive_state(), state)
            save.side_effect = None
            archive.process_pst('eddie', None, {}, state, Mock())
            self.assertEqual(archive.load_archive_state()['pending_pst'], {})
            self.assertIn('pst:eddie:one', archive.load_archive_state()['done'])


if __name__ == '__main__':
    unittest.main()
