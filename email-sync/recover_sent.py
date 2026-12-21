"""Local-only audit/export of headerless Sent Items. Never calls Firestore or changes sync state."""
import argparse
from collections import Counter
from email import message_from_bytes, policy
from hashlib import sha256
import json
import os
from pathlib import Path
import tempfile

import pypff
from common import get_body
from pst_recovery import SENT, SentIndex, message_id, resolve


def folders(folder):
    for child in folder.sub_folders:
        if (child.name or '').lower() in SENT:
            yield child
        yield from folders(child)


def digest(data):
    return sha256(data).hexdigest()


def attachment_hashes(msg):
    return [digest(a.get_payload(decode=True)) for a in msg.iter_attachments()]


def verify_record(base, record):
    if record['method'] == 'reconstructed':
        raw = (base / record['file']).read_bytes()
    else:
        with Path(record['mbox']).open('rb') as stream:
            stream.seek(record['offset'])
            raw = stream.read(record['size'])
    if digest(raw) != record['sha256']:
        raise ValueError('Content digest mismatch')
    msg = message_from_bytes(raw, policy=policy.default)
    if digest(message_id(msg.get('Message-ID', '')).encode()) != record['id_hash']:
        raise ValueError('Message identity mismatch')
    if record['method'] == 'reconstructed':
        if not get_body(msg).strip() or attachment_hashes(msg) != record['attachments']:
            raise ValueError('Incomplete Outlook reconstruction')


def recover(path, output, expected):
    index = SentIndex()
    for source in sorted(path.parent.glob('Sent*.mbox/mbox')):
        index.scan(source)
    if not index.ids:
        raise ValueError('No Sent mbox reference set')
    report = {}
    files = {}
    counts = Counter()
    pst = pypff.file()
    pst.open(str(path), 'r')
    try:
        def collect(item, mid, method, msg):
            key = digest(mid.encode())
            if key in report:
                raise ValueError('Ambiguous repeated identity')
            entry = dict(item=item.identifier, id_hash=key, method=method)
            if msg is None:
                mbox, start, end = index.ids[mid][0]
                with mbox.open('rb') as stream:
                    stream.seek(start)
                    raw = stream.read(end-start)
                entry.update(mbox=str(mbox), offset=start, size=len(raw))
            else:
                raw = msg.as_bytes()
                name = f'{item.identifier}.eml'
                hashes = [digest(a.read_buffer(a.get_size())) for a in item.attachments]
                if len(hashes) != item.number_of_attachments:
                    raise ValueError('Attachment count mismatch')
                entry.update(file=name, attachments=hashes)
                files[name] = raw
            entry['sha256'] = digest(raw)
            report[key] = entry

        for folder in folders(pst.root_folder):
            indices = [i for i in range(folder.number_of_sub_messages)
                       if not folder.get_sub_message(i).get_transport_headers()]
            if indices:
                counts.update(resolve(folder, indices, path, index, collect, include_files=True))
    finally:
        pst.close()

    print('Resolution:', dict(counts), flush=True)
    if counts['pending'] or len(report) != expected:
        raise ValueError('Incomplete recovery. No output written.')
    verify_only = output.exists()
    if verify_only:
        previous = json.loads((output / 'index.json').read_text())
        if set(previous) != set(report):
            raise ValueError('Existing index has different messages')
        for key, old in previous.items():
            new = report[key]
            if old != new:
                # MIME boundaries are generated on serialization. Compare the
                # reconstructed payloads independently of those delimiters.
                if old['method'] != 'reconstructed' or dict(old, sha256=new['sha256']) != new:
                    raise ValueError('Recovery sources changed')
                original = message_from_bytes((output / old['file']).read_bytes(), policy=policy.default)
                rebuilt = message_from_bytes(files[new['file']], policy=policy.default)
                if get_body(original) != get_body(rebuilt):
                    raise ValueError('Recovered body changed')
            verify_record(output, old)
        print('Verified existing recovery, no writes:', len(report))
        return

    # Publish only after reading back every index entry and attachment.
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        stage = Path(tmp) / 'recovery'
        stage.mkdir(mode=0o700)
        for name, data in files.items():
            (stage / name).write_bytes(data)
        manifest = stage / 'index.json'
        manifest.write_text(json.dumps(report, indent=2, sort_keys=True))
        for row in json.loads(manifest.read_text()).values():
            verify_record(stage, row)
        stage.rename(output)
    print('Verified:', len(report), 'unique messages;', len(files), 'new email file(s)')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pst', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--expected', type=int, required=True)
    args = parser.parse_args()
    os.umask(0o077)
    recover(args.pst.resolve(), args.output.absolute(), args.expected)
