"""Hourly fallback while the weekly importer owns the mailbox sync lock."""
import email
import imaplib
import ssl

from common import Firestore, load_env, sign_in
from draft_replies import record_replies
from sync import load_state


def new_headers(mailbox, last_uid):
    if mailbox.select('INBOX', readonly=True)[0] != 'OK':
        raise RuntimeError('Cannot open INBOX')
    status, data = mailbox.uid('search', None, f'UID {last_uid + 1}:*')
    if status != 'OK' or not data or data[0] is None:
        raise RuntimeError('Inbox search failed')
    # UID n:* may return the previous message when no newer mail exists.
    ids = [uid for uid in data[0].split() if int(uid) > last_uid]
    for start in range(0, len(ids), 50):
        batch = ids[start:start+50]
        status, parts = mailbox.uid('fetch', b','.join(batch), '(BODY.PEEK[HEADER])')
        headers = [part[1] for part in parts if isinstance(part, tuple)] if status == 'OK' else []
        if len(headers) != len(batch):
            raise RuntimeError('Incomplete inbox header fetch')
        for header in headers:
            yield email.message_from_bytes(header)


def main():
    # Never modify the full sync cursor or attempt a first-run mailbox backfill.
    last_uid = load_state()['uids'].get('INBOX', 0)
    if not last_uid:
        print('Awaiting initial inbox sync')
        return
    env = load_env()
    with imaplib.IMAP4_SSL(env['IMAP_HOST'], int(env['IMAP_PORT']),
                           ssl_context=ssl.create_default_context(), timeout=60) as mailbox:
        mailbox.login(env['IMAP_USER'], env['IMAP_PASS'])
        headers = list(new_headers(mailbox, last_uid))
    if headers:
        fs = Firestore(env['FIREBASE_PROJECT_ID'], sign_in(env))
        print('Daily Drafts replies detected:', record_replies(fs, headers))


if __name__ == '__main__':
    main()
