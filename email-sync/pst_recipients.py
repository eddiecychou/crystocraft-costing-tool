"""Read the Outlook recipient table missing from the Python pypff API.

Use only public C functions exported by the installed libpff extension.
Keep an independent read-only handle, never inspect Python object memory.
"""
from contextlib import contextmanager
import ctypes as c
import os

import pypff


class RecipientTable:
    def __init__(self):
        self.lib = c.CDLL(pypff.__file__)

    def call(self, name, *args):
        # All these libpff operations take a final optional error pointer.
        function = getattr(self.lib, 'libpff_' + name)
        if function(*args, None) != 1:
            raise ValueError('Cannot read PST ' + name)

    def number(self, name, *args, kind=c.c_int):
        result = kind()
        self.call(name, *args, c.byref(result))
        return result.value

    @contextmanager
    def handle(self, kind, name, *args):
        ptr = c.c_void_p()
        self.call(name, *args, c.byref(ptr))
        try:
            yield ptr
        finally:
            self.call(kind + '_free', c.byref(ptr))

    def text(self, entry):
        size = self.number('record_entry_get_data_as_utf8_string_size', entry, kind=c.c_size_t)
        if not 0 < size <= 65536:
            raise ValueError('Invalid recipient data length')
        buf = c.create_string_buffer(size)
        self.call('record_entry_get_data_as_utf8_string', entry, buf, c.c_size_t(size))
        return buf.value.decode('utf-8')

    def rows(self, file, identifier):
        with self.handle('item', 'file_get_item_by_identifier', file, c.c_uint32(identifier)) as item, \
             self.handle('item', 'message_get_recipients', item) as table:
            for i in range(self.number('item_get_number_of_record_sets', table)):
                with self.handle('record_set', 'item_get_record_set_by_index', table, i) as row:
                    fields = {}
                    for j in range(self.number('record_set_get_number_of_entries', row)):
                        with self.handle('record_entry', 'record_set_get_entry_by_index', row, j) as entry:
                            tag = self.number('record_entry_get_entry_type', entry, kind=c.c_uint32)
                            if tag == 0x0C15:
                                fields[tag] = self.number('record_entry_get_data_as_32bit_integer', entry)
                            elif tag in (0x39FE, 0x3003):
                                fields[tag] = self.text(entry)
                    yield fields.get(0x0C15), fields.get(0x39FE) or fields.get(0x3003, '')


@contextmanager
def recipient_reader(path):
    table = RecipientTable()
    with table.handle('file', 'file_initialize') as handle:
        table.call('file_open', handle, os.fsencode(path), 1)  # LIBPFF_ACCESS_FLAG_READ
        try:
            yield lambda identifier: list(table.rows(handle, identifier))
        finally:
            table.lib.libpff_file_close(handle, None)  # close returns zero on success
