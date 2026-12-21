"""Match incoming mail to sent Daily Drafts. Never infer a reply from a subject alone."""
import re
from collections import defaultdict
from datetime import datetime, timezone
from email.utils import getaddresses, parsedate_to_datetime
from urllib.parse import quote, urlencode

from common import decode, OWN_DOMAINS

MESSAGE_ID = re.compile(r'<[^<>\s@]+@[^<>\s@]+>')
AUTO_SUBJECT = re.compile(
    r'^(?:(?:re|fw|fwd|aw|sv)\s*:\s*)*(?:auto(?:matic|mated)?[ -]?(?:reply|response|responder)'
    r'|automatic message|away from (?:the )?office|out[ -]of[ -](?:the[ -])?office|ooo\b|vacation (?:reply|response)|undeliverable'
    r'|delivery (?:status notification|failure)|returned mail|read:|delivered:'
    r'|自動回[覆復]|自动回复|不在辦公室|不在办公室|réponse automatique|automatische antwort'
    r'|abwesenheitsnotiz|自動返信)', re.I)
FIELDS = ('status', 'sentMessageId', 'sentAt', 'customerEmail', 'cc', 'repliedAt')


def addresses(value):
    values = value if isinstance(value, list) else [value]
    return {addr.lower() for _, addr in getaddresses(
        [s.replace(';', ',') for s in values if isinstance(s, str)]) if '@' in addr}


def candidate(msg):
    """Use direct parent, or only the final References ID if In-Reply-To is absent."""
    auto = msg.get('Auto-Submitted', 'no').split(';')[0].strip().lower()
    if (auto != 'no' or msg.get('Precedence', '').lower() in ('bulk', 'list', 'junk', 'auto_reply')
            or any(h in msg for h in ('X-Autoreply', 'X-Autorespond', 'X-Auto-Reply', 'X-Autoresponder', 'List-Id'))
            or msg.get_content_type() == 'multipart/report' or msg.get('Return-Path', '').strip() == '<>'
            or AUTO_SUBJECT.match(decode(msg.get('Subject', '')).strip())):
        return None
    senders = addresses(msg.get_all('From', []))
    if len(senders) != 1:
        return None
    sender = next(iter(senders))
    local, domain = sender.rsplit('@', 1)
    if domain in OWN_DOMAINS or local in ('mailer-daemon', 'postmaster', 'noreply', 'no-reply', 'do-not-reply'):
        return None
    direct = msg.get_all('In-Reply-To')
    ids = MESSAGE_ID.findall(' '.join(direct or msg.get_all('References', [])))
    if not ids or (direct and len(ids) != 1) or ids[-1] == msg.get('Message-ID', '').strip():
        return None
    try:
        date = parsedate_to_datetime(msg.get('Date', ''))
        if not date or not date.tzinfo or date > datetime.now(timezone.utc):
            return None
        return ids[-1], sender, date.astimezone(timezone.utc)
    except (ValueError, TypeError, OverflowError, IndexError):
        return None


def matches(fs, inbox):
    by_parent = defaultdict(list)
    for msg in inbox:
        # Malformed mail must not prevent the rest of the inbox from syncing.
        try:
            row = candidate(msg)
        except (ValueError, TypeError, UnicodeError, IndexError):
            continue
        if row:
            parent, sender, date = row
            by_parent[parent].append((date, sender))
    # Accept both RFC brackets and bare stored IDs. Two spellings per ID
    # keep the Firestore IN query within 30 values.
    parents = list(by_parent)
    for i in range(0, len(parents), 15):
        values = [{'stringValue': value} for key in parents[i:i+15] for value in (key, key[1:-1])]
        query = {
            'from': [{'collectionId': 'outreach_drafts'}],
            'select': {'fields': [{'fieldPath': field} for field in FIELDS]},
            'where': {'fieldFilter': {'field': {'fieldPath': 'sentMessageId'}, 'op': 'IN',
                                      'value': {'arrayValue': {'values': values}}}},
        }
        docs = defaultdict(list)
        for result in fs._req('POST', ':runQuery', {'structuredQuery': query}):
            if 'document' not in result:
                continue
            doc = result['document']
            fields = doc['fields']
            if fields.get('status', {}).get('stringValue') == 'sent':
                key = fields['sentMessageId']['stringValue'].strip('<>')
                docs['<' + key + '>'].append(doc)
        for key, rows in docs.items():
            if len(rows) != 1:
                continue
            doc = rows[0]
            fields = doc['fields']
            if 'repliedAt' in fields and 'nullValue' not in fields['repliedAt']:
                continue
            try:
                sent = datetime.fromisoformat(fields['sentAt']['timestampValue'].replace('Z', '+00:00'))
            except (KeyError, ValueError, TypeError):
                continue
            if not sent.tzinfo:
                continue
            to = addresses(fields.get('customerEmail', {}).get('stringValue'))
            cc = fields.get('cc', {})
            copied = addresses(cc.get('stringValue') or [
                v.get('stringValue') for v in cc.get('arrayValue', {}).get('values', [])])
            for date, sender in sorted(by_parent[key]):
                if date >= sent and sender in to | copied:
                    yield doc, date, 'To' if sender in to else 'CC'
                    break


def record_replies(fs, inbox):
    return save_matches(fs, matches(fs, inbox))


def save_matches(fs, found):
    count = 0
    for doc, date, role in found:
        fields = {'repliedAt': {'timestampValue': date.isoformat()},
                  'repliedChannel': {'stringValue': 'Email'},
                  'emailReplyRecipient': {'stringValue': role}}
        # A concurrent manual log or changed recipient invalidates this match.
        params = urlencode({'currentDocument.updateTime': doc['updateTime'],
                            'updateMask.fieldPaths': list(fields)}, doseq=True)
        path = 'outreach_drafts/' + quote(doc['name'].rsplit('/', 1)[-1], safe='')
        if fs._req('PATCH', path, {'fields': fields}, '?' + params):
            count += 1
    return count


def recheck(fs, mailbox, draft_id, apply=False):
    """Reconcile a single earlier send without changing any IMAP cursor."""
    import email
    if not re.fullmatch(r'[A-Za-z0-9_-]+', draft_id):
        raise ValueError('Invalid draft ID')
    doc = fs.get('outreach_drafts/' + draft_id)
    if not doc or doc['fields'].get('status', {}).get('stringValue') != 'sent':
        raise ValueError('Sent draft not found')
    parent = doc['fields'].get('sentMessageId', {}).get('stringValue', '').strip('<>')
    if not re.fullmatch(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+', parent):
        raise ValueError('No searchable outbound Message-ID')
    if mailbox.select('INBOX', readonly=True)[0] != 'OK':
        raise RuntimeError('Cannot open inbox')
    status, data = mailbox.uid('search', None, 'OR HEADER In-Reply-To "<' + parent +
                               '>" HEADER References "<' + parent + '>"')
    if status != 'OK':
        raise RuntimeError('Header search failed')
    ids = data[0].split()
    inbox = []
    for i in range(0, len(ids), 50):
        status, parts = mailbox.uid('fetch', b','.join(ids[i:i+50]), '(BODY.PEEK[HEADER])')
        if status != 'OK':
            raise RuntimeError('Header fetch failed')
        inbox.extend(email.message_from_bytes(p[1]) for p in parts if isinstance(p, tuple))
    eligible = [m for m in inbox if (candidate(m) or (None,))[0] == '<' + parent + '>']
    found = list(matches(fs, eligible))
    if len(found) != 1 or found[0][0]['name'] != doc['name'] or found[0][0]['updateTime'] != doc['updateTime']:
        print('No new unambiguous reply for this draft.')
        return 0
    _, date, role = found[0]
    print('Matched', role, date.isoformat(), 'from', len(inbox), 'headers')
    return save_matches(fs, found) if apply else 0


if __name__ == '__main__':
    import argparse
    import imaplib
    import ssl
    from common import Firestore, load_env, sign_in
    parser = argparse.ArgumentParser(description='Check one sent Daily Draft for a verified inbox reply')
    parser.add_argument('draft_id')
    parser.add_argument('--apply', action='store_true', help='Record the matched reply on this draft')
    args = parser.parse_args()
    env = load_env()
    store = Firestore(env['FIREBASE_PROJECT_ID'], sign_in(env))
    with imaplib.IMAP4_SSL(env['IMAP_HOST'], int(env['IMAP_PORT']),
                           ssl_context=ssl.create_default_context(), timeout=60) as mailbox:
        mailbox.login(env['IMAP_USER'], env['IMAP_PASS'])
        print('Drafts updated:', recheck(store, mailbox, args.draft_id, args.apply))
