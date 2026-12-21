import unittest
from unittest.mock import Mock, patch
import sync
from email.message import EmailMessage
from urllib.parse import parse_qs

from common import to_fs_value
from draft_replies import candidate, record_replies, recheck


def reply(sender='Copy <copy@example.org>', subject='Re: Catalogue', minute=39):
    msg = EmailMessage()
    msg['From'] = sender
    msg['Subject'] = subject
    msg['Date'] = f'Wed, 04 Mar 2020 10:{minute:02d}:00 +0800'
    msg['Message-ID'] = f'<reply-{minute}@example.org>'
    msg['In-Reply-To'] = '<outgoing@example.net>'
    return msg


class FakeStore:
    def __init__(self):
        self.fields = {k: to_fs_value(v) for k, v in {
            'sentMessageId': '<outgoing@example.net>', 'customerEmail': 'buyer@example.org',
            'status': 'sent', 'cc': 'First <first@example.org>; COPY@example.org',
        }.items()}
        self.fields['sentAt'] = {'timestampValue': '2020-03-04T02:00:00Z'}
        self.updates = []
        self.duplicate = False

    def _req(self, method, path, body, params=''):
        if method == 'POST':
            assert path == ':runQuery'
            condition = body['structuredQuery']['where']['fieldFilter']
            assert condition['field']['fieldPath'] == 'sentMessageId'
            if self.fields['sentMessageId'] not in condition['value']['arrayValue']['values']:
                return [{'readTime': 'now'}]
            doc = {'fields': self.fields, 'name': 'outreach_drafts/qa', 'updateTime': 'version+1'}
            return [{'document': doc}] * (2 if self.duplicate else 1)
        assert method == 'PATCH' and path == 'outreach_drafts/qa'
        query = parse_qs(params[1:])
        assert query['currentDocument.updateTime'] == ['version+1']
        assert set(query['updateMask.fieldPaths']) == set(body['fields']) == {
            'repliedAt', 'repliedChannel', 'emailReplyRecipient'}
        self.fields.update(body['fields'])
        self.updates.append(body)
        return body


class DraftReplies(unittest.TestCase):
    def test_sync_only_passes_inbox_and_retries_before_checkpoint(self):
        incoming, sent = reply(), reply(minute=45)
        fs = Mock()
        config = dict(ADMIN_EMAIL='admin', ADMIN_PASSWORD='mock', IMAP_HOST='fictional.invalid',
                      IMAP_PORT=993, IMAP_USER='fixture', IMAP_PASS='mock', FIREBASE_PROJECT_ID='demo')
        with patch('sys.argv', ['sync.py']), patch.object(sync.imaplib, 'IMAP4_SSL'), patch.multiple(
                sync, load_env=lambda: config, sign_in=lambda _: 'fixture', Firestore=lambda *a, **kw: fs,
                load_customer_index=Mock(return_value={}), load_marketing_contact_index=Mock(return_value={}),
                load_state=lambda: {'uids': {}}, match_and_upsert=Mock(),
                fetch_new_messages=lambda m, folder, *a, **kw: ([incoming if folder == 'INBOX' else sent], 1),
                record_replies=Mock(return_value=1), save_state=Mock()), patch('builtins.print'):
            sync.main()
            sync.record_replies.assert_called_once_with(fs, [incoming])
            sync.save_state.assert_called_once()
            sync.save_state.reset_mock()
            sync.record_replies.side_effect = RuntimeError('version conflict')
            with self.assertRaises(RuntimeError):
                sync.main()
            sync.save_state.assert_not_called()

    def test_single_draft_preview_apply_and_replay(self):
        store = FakeStore()
        store.get = Mock(return_value={'fields': store.fields, 'name': 'outreach_drafts/qa', 'updateTime': 'version+1'})
        box = Mock()
        box.select.return_value = ('OK', [])
        box.uid.side_effect = [('OK', [b'1 2']), ('OK', [(b'1', reply(subject='Automatic reply').as_bytes()),
                                                        (b'2', reply().as_bytes())])] * 3
        self.assertEqual(recheck(store, box, 'qa'), 0)
        self.assertFalse(store.updates)
        box.select.assert_called_with('INBOX', readonly=True)
        self.assertEqual(recheck(store, box, 'qa', True), 1)
        self.assertEqual(recheck(store, box, 'qa', True), 0)
        self.assertEqual(len(store.updates), 1)

    def test_cc_and_repeat(self):
        store = FakeStore()
        inbox = [reply(minute=50), reply(subject='Automatic reply: Catalogue', minute=18), reply(), reply()]
        self.assertEqual(record_replies(store, inbox), 1)
        self.assertEqual(store.fields['repliedAt']['timestampValue'], '2020-03-04T02:39:00+00:00')
        self.assertEqual(store.fields['emailReplyRecipient']['stringValue'], 'CC')
        self.assertEqual(store.fields['repliedChannel']['stringValue'], 'Email')
        self.assertEqual(record_replies(store, inbox), 0)
        self.assertEqual(len(store.updates), 1)

    def test_to_and_last_reference(self):
        store = FakeStore()
        store.fields['sentMessageId'] = to_fs_value('outgoing@example.net')
        msg = reply(sender='buyer@example.org')
        del msg['In-Reply-To']
        msg['References'] = '<earlier@example.net> <outgoing@example.net>'
        self.assertEqual(record_replies(store, [msg]), 1)
        self.assertEqual(store.fields['emailReplyRecipient']['stringValue'], 'To')

    def test_no_thread_guess(self):
        msg = reply()
        msg.replace_header('In-Reply-To', '<later@example.org>')
        msg['References'] = '<outgoing@example.net> <later@example.org>'
        self.assertEqual(record_replies(FakeStore(), [msg]), 0)
        del msg['In-Reply-To']
        self.assertEqual(record_replies(FakeStore(), [msg]), 0)
        self.assertEqual(record_replies(FakeStore(), [reply(sender='other@example.org')]), 0)

    def test_auto_and_reports(self):
        for name, value in [('Auto-Submitted','auto-generated'), ('Auto-Submitted','auto-replied'),
                            ('X-Autoreply','yes'), ('Content-Type','multipart/report'), ('Return-Path','<>')]:
            msg = reply()
            msg[name] = value
            self.assertIsNone(candidate(msg), name)
        for subject in ['Re: Automatic reply: Offer', 'Out of Office', '自動回覆: 訂單', 'Undeliverable: Offer']:
            self.assertIsNone(candidate(reply(subject=subject)), subject)

    def test_preserve_manual_and_ambiguous(self):
        for field, value in [('repliedAt', {'timestampValue':'2020-03-04T02:10:00Z'}),
                             ('status',to_fs_value('pending_review')),
                             ('sentAt',{'timestampValue':'2020-03-04T03:00:00Z'})]:
            store = FakeStore()
            store.fields[field] = value
            self.assertEqual(record_replies(store, [reply()]), 0)
        store = FakeStore()
        store.duplicate = True
        self.assertEqual(record_replies(store, [reply()]), 0)


if __name__ == '__main__':
    unittest.main()
