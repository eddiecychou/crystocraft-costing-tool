"""Fictional Outlook items, no local folders or external services required."""
from contextlib import nullcontext
from datetime import datetime
from email.message import EmailMessage
from pathlib import Path
from types import SimpleNamespace
from unittest import TestCase, main
from unittest.mock import Mock, patch
import sys
import tempfile

with patch.dict(sys.modules, {'pypff': Mock()}):
    import pst_recovery as rec
    import recover_sent


def message(mid):
    msg = EmailMessage()
    msg['Message-ID'] = mid
    msg['From'] = 'sender@example.org'
    msg['To'] = 'buyer@example.net'
    msg['Cc'] = 'other@example.net'
    msg['Subject'] = 'Sample'
    msg['In-Reply-To'] = '<parent@example.net>'
    msg['Date'] = 'Thu, 23 Jan 2025 06:29:59 +0000'
    msg.set_content('Sample message')
    return msg


def fields(values):
    return {k: SimpleNamespace(data_as_string=v) for k, v in values.items()}


class Recovery(TestCase):
    def setUp(self):
        self.idx = rec.SentIndex()
        self.original = message('<sent@example.org>')
        self.idx.add(self.original, ('fixture', 0))
        self.sig = rec.mail_signature(self.original)

    def test_folded_id_and_strict_signature(self):
        self.assertEqual(rec.message_id(' <sent@\n example.org>'), '<sent@example.org>')
        self.assertEqual(self.idx.find('<sent@example.org>', None)[1], 'exact')
        self.assertEqual(self.idx.find('', self.sig)[1], 'corroborated')
        for i in range(len(self.sig)):
            changed = list(self.sig)
            changed[i] = 'different'
            with self.assertRaises(ValueError):
                self.idx.find('', tuple(changed))

    def test_conflicting_id_and_ambiguous_matches_are_pending(self):
        with self.assertRaises(ValueError):
            self.idx.find('<other@example.org>', self.sig)
        self.idx.add(message('<other@example.org>'), ('fixture', 1))
        with self.assertRaises(ValueError):
            self.idx.find('', self.sig)

    def test_exchange_requires_verified_alias(self):
        props = fields({0xc1f:'/o=org/cn=one', 0xc1e:'EX', 0x76:'/o=org/cn=one', 0x5d07:'a@example.net'})
        with self.assertRaises(ValueError):
            rec.sender_for(props, {})
        aliases = {'/o=org/cn=one': {'a@example.net','b@example.net'}}
        self.assertEqual(rec.sender_for(props, aliases), 'a@example.net')
        props[0x76].data_as_string = '/o=org/cn=two'
        with self.assertRaises(ValueError):
            rec.sender_for(props, aliases)

    def test_recovery_and_idempotent_retry(self):
        exact = message('<exact@example.org>')
        exact.replace_header('Subject', 'Different')
        self.idx.add(exact, ('fixture', 1))
        originals = [fields({0x1035:'<exact@example.org>'}),
                     fields({0xc1f:'sender@example.org', 0x1042:'<parent@example.net>'}),
                     fields({0xc1f:'sender@example.org', 0x1042:'<second@example.net>',
                             0x1035:'<new@example.org>', 0x1a:'IPM.Note'}),
                     fields({0x1035:'invalid'})]
        items = [SimpleNamespace(identifier=i, client_submit_time=datetime(2025,1,23,6,29,59),
                                 subject='Sample', plain_text_body=b'Test', html_body=None)
                 for i in range(len(originals))]
        folder = Mock()
        folder.get_sub_message.side_effect = items.__getitem__
        rows = [(1,'buyer@example.net'),(2,'other@example.net'),(3,'private@example.net')]
        def run():
            output = {}
            with patch.object(rec, 'tags', side_effect=lambda item:originals[item.identifier]), \
                 patch.object(rec, 'recipient_reader', return_value=nullcontext(lambda _:rows)):
                counts = rec.resolve(folder, range(len(items)), 'test', self.idx,
                                     lambda item, mid, method, msg: output.update({mid:msg}))
            self.assertEqual([counts[k] for k in ('exact','corroborated','reconstructed','pending')], [1]*4)
            self.assertEqual(len(output), 3)
            msg = output['<new@example.org>']
            self.assertNotIn('private@example.net', msg.as_string())
            self.assertEqual(rec.get_body(msg).strip(), 'Test')
            return msg.as_bytes()
        self.assertEqual(run(), run())

    def test_incomplete_attachment_fails_closed(self):
        part = Mock()
        part.get_size.return_value = 4
        part.read_buffer.return_value = b'x'
        item = SimpleNamespace(subject='sample', client_submit_time=datetime(2025, 1, 1),
                               plain_text_body=b'test', html_body=None, attachments=[part])
        with patch.object(rec,'tags',return_value={}), self.assertRaises(ValueError):
            rec.rebuild(item,fields({0x1a:'IPM.Note'}),'<sample@example.org>',
                        'sender@example.org',['buyer@example.net'],[],True)

    def test_index_readback_rejects_changed_bytes(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)/'mbox'
            raw = self.original.as_bytes()
            path.write_bytes(b'From user test\n' + raw)
            idx = rec.SentIndex()
            idx.scan(path)
            source, start, end = idx.ids['<sent@example.org>'][0]
            record = dict(mbox=source, offset=start, size=end-start, method='exact',
                          id_hash=recover_sent.digest(b'<sent@example.org>'),
                          sha256=recover_sent.digest(raw))
            recover_sent.verify_record(path.parent, record)
            path.write_bytes(b'From user test\n' + raw.replace(b'Sample', b'Edited'))
            with self.assertRaises(ValueError):
                recover_sent.verify_record(path.parent, record)


if __name__ == '__main__':
    main()
