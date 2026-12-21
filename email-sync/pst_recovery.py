"""Resolve headerless Sent Items without inventing identities or reimporting mbox mail."""
from collections import defaultdict, Counter
from datetime import timezone
from email import message_from_bytes, utils, policy
from email.message import EmailMessage
import mmap
from pathlib import Path
import re

from common import decode, get_body
from pst_recipients import recipient_reader

SENT = {'sent items', 'sent mail', 'sent messages', 'sent', '寄件備份', '已傳送郵件', '已发送邮件'}
ID = re.compile(r'<[^<>\s@]+@[^<>\s@]+>')


def tags(item):
    return {e.entry_type: e for e in item.record_sets[0].entries}


def field(fields, key):
    return (fields[key].data_as_string or '').strip() if key in fields else ''


def message_id(raw):
    mid = ''.join(raw.split())
    return mid if ID.fullmatch(mid) else ''


def address(value):
    value = value.strip().lower()
    if not re.fullmatch(r'[^@\s,;<>]+@[^@\s,;<>]+', value):
        raise ValueError('Unresolved SMTP address')
    return value


def addresses(msg, role):
    return frozenset(address(v) for _, v in utils.getaddresses(msg.get_all(role, [])))


def signature(subject, date, sender, to, cc, parent):
    if not (subject and date and date.tzinfo and sender and to and parent):
        raise ValueError('Insufficient match evidence')
    return (' '.join(subject.lower().split()), int(date.timestamp()), sender,
            frozenset(to), frozenset(cc), parent)


def mail_signature(msg):
    sender, = addresses(msg, 'From')
    return signature(decode(msg.get('Subject', '')), utils.parsedate_to_datetime(msg.get('Date', '')),
                     sender, addresses(msg, 'To'), addresses(msg, 'Cc'),
                     message_id(msg.get('In-Reply-To', '')))


class SentIndex:
    def __init__(self):
        self.ids = defaultdict(list)
        self.signatures = defaultdict(set)
        self.senders = defaultdict(set)

    def add(self, msg, location):
        mid = message_id(msg.get('Message-ID', ''))
        if not mid:
            return
        self.ids[mid].append(location)
        try:
            sender, = addresses(msg, "From")
            self.senders[mid].add(sender)
            self.signatures[mail_signature(msg)].add(mid)
        except (ValueError, TypeError, OverflowError, UnicodeError, IndexError):
            pass  # usable by exact ID only

    def scan(self, path):
        # Index byte ranges, not message bodies. No mbox lock, creation or writes.
        with path.open('rb') as stream, mmap.mmap(stream.fileno(), 0, access=mmap.ACCESS_READ) as data:
            pos = 0
            while pos < len(data):
                if data[pos:pos+5] != b'From ':
                    raise ValueError('Invalid mbox envelope')
                start = data.find(b'\n', pos) + 1
                if not start:
                    raise ValueError('Truncated mbox envelope')
                nxt = data.find(b'\nFrom ', start)
                pos = nxt + 1 if nxt >= 0 else len(data)
                header = re.search(br'\r?\n\r?\n', data[start:min(start+262144, pos)])
                if not header:
                    raise ValueError('Cannot index mbox headers')
                self.add(message_from_bytes(data[start:start+header.end()]), (path, start, pos))

    def find(self, mid, sig):
        if mid and mid in self.ids:
            return mid, 'exact'
        candidates = self.signatures.get(sig, set())
        if not mid and len(candidates) == 1:
            return next(iter(candidates)), 'corroborated'
        if not mid or candidates:
            raise ValueError('Missing or conflicting identity')
        return mid, 'reconstructed'


def recipients(reader, item):
    rows = {1: [], 2: []}
    for kind, raw in reader(item.identifier):
        if kind == 3:
            continue  # Never use blind recipients for CRM association.
        if kind not in rows:
            raise ValueError('Unknown recipient type')
        rows[kind].append(address(raw))
    if not rows[1]:
        raise ValueError('No To address')
    return rows[1], rows[2]


def submit_time(item):
    dt = item.client_submit_time
    if not dt:
        raise ValueError('Missing submission time')
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def sender_for(fields, aliases):
    raw = field(fields, 0x0C1F).lower()
    if field(fields, 0x0C1E).upper() == 'EX':
        known = aliases.get(raw, set())
        # An Exchange DN can send from several aliases. Only accept another
        # SMTP property when its paired DN is the very same sender and an
        # exact-ID Sent copy independently confirms that address.
        paired = {field(fields, smtp).lower() for dn, smtp in
                  [(0x0076, 0x5D07), (0x0078, 0x5D08), (0x0065, 0x5D02)]
                  if raw and field(fields, dn).lower() == raw and field(fields, smtp)}
        if paired:
            known = known.intersection(paired) if len(paired) == 1 else set()
        if not raw or len(known) != 1:
            raise ValueError('Unverified Exchange sender')
        return next(iter(known))
    return address(raw)


def rebuild(item, fields, mid, sender, to, cc, include_files):
    if field(fields, 0x001A) != 'IPM.Note':
        raise ValueError('Unsupported Outlook item')
    msg = EmailMessage(policy=policy.SMTP)
    msg['Message-ID'] = mid
    msg['From'] = sender
    msg['To'] = ', '.join(to)
    if cc:
        msg['Cc'] = ', '.join(cc)
    msg['Date'] = utils.format_datetime(submit_time(item))
    msg['Subject'] = item.subject
    for tag, name in [(0x1039, 'References'), (0x1042, 'In-Reply-To')]:
        refs = ID.findall(field(fields, tag))
        if refs:
            msg[name] = ' '.join(refs)
    for key, subtype in [('plain_text_body', 'plain'), ('html_body', 'html')]:
        try:
            raw = getattr(item, key)
        except OSError:
            continue
        if not raw:
            continue
        if isinstance(raw, bytes):
            cp = fields[0x3FDE].data_as_integer if 0x3FDE in fields else 65001
            raw = raw.decode('utf-8' if cp == 65001 else f'cp{cp}')
        if msg.is_multipart() or msg.get_payload():
            msg.add_alternative(raw, subtype=subtype)
        else:
            msg.set_content(raw, subtype=subtype)
    if not get_body(msg).strip():
        raise ValueError('Empty reconstructed message')
    if include_files:
        for i, part in enumerate(item.attachments):
            meta = tags(part)
            size = part.get_size()
            if size > 100 * 1024 * 1024:
                raise ValueError('Large attachment needs separate review')
            data = part.read_buffer(size)
            if len(data) != size:
                raise ValueError('Incomplete attachment')
            filename = field(meta, 0x3707) or field(meta, 0x3704) or f'attachment-{i+1}'
            mime = field(meta, 0x370E) or 'application/octet-stream'
            major, minor = mime.split('/', 1)
            cid = field(meta, 0x3712).strip('<>')
            msg.add_attachment(data, maintype=major, subtype=minor,
                               filename=Path(filename.replace(chr(92), '/')).name,
                               cid=f'<{cid}>' if cid else None,
                               disposition='inline' if cid else 'attachment')
    return msg


def resolve(folder, indices, pst_path, index, emit, include_files=False):
    """Map only confirmed headerless records. Reject ambiguous matches and malformed items."""
    aliases = defaultdict(set)
    counts = Counter()
    errors = (AttributeError, ValueError, TypeError, OSError, IndexError, LookupError, OverflowError)
    for i in indices:
        try:
            item = folder.get_sub_message(i)
            fields = tags(item)
            mid = message_id(field(fields, 0x1035))
            origin = field(fields, 0x0C1F).lower()
            if origin and field(fields, 0x0C1E).upper() == 'EX' and mid in index.ids:
                aliases[origin].update(index.senders[mid])
        except errors:
            continue
    seen = set()
    with recipient_reader(pst_path) as reader:
        for i in indices:
            try:
                item = folder.get_sub_message(i)
                fields = tags(item)
                raw_id = field(fields, 0x1035)
                mid = message_id(raw_id)
                if raw_id and not mid:
                    raise ValueError('Malformed ID')
                sig = None
                if mid not in index.ids:
                    to, cc = recipients(reader, item)
                    sender = sender_for(fields, aliases)
                    sig = signature(item.subject, submit_time(item), sender, to, cc,
                                    message_id(field(fields, 0x1042)))
                mid, method = index.find(mid, sig)
                if mid in seen:
                    raise ValueError('Repeated item in PST')
                msg = None
                if method == 'reconstructed':
                    msg = rebuild(item, fields, mid, sender, to, cc, include_files)
            except errors as exc:
                counts['pending'] += 1
                counts['error-' + type(exc).__name__] += 1
                continue
            emit(item, mid, method, msg)
            seen.add(mid)
            counts[method] += 1
    return counts
