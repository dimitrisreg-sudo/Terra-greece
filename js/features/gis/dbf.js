const supported = ['utf-8', 'windows-1253'];

function encodingOf(value) {
  const name = value.trim().toLowerCase().replace(/^\uFEFF/, '');
  if (['65001', 'utf8', 'utf-8'].includes(name)) return 'utf-8';
  if (['1253', 'cp1253', 'windows-1253', 'ansi 1253'].includes(name)) return 'windows-1253';
}

export function readDbf(bytes, count, { cpg, encoding } = {}) {
  const error = () => new Error('Άκυρη ή μη υποστηριζόμενη δομή DBF.');
  if (bytes.length < 33) throw error();
  const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const start = header.getUint16(8, true);
  const width = header.getUint16(10, true);
  if (header.getUint32(4, true) !== count || start < 33 || start > bytes.length || (start - 33) % 32
    || bytes[start - 1] !== 13 || !width || start + width * count > bytes.length) throw error();
  const fields = [];
  let offset = 1;
  for (let at = 32; at < start - 1; at += 32) {
    const name = bytes.subarray(at, at + 11);
    const zero = name.indexOf(0);
    const size = bytes[at + 16];
    if (!size || !'CNFDL'.includes(String.fromCharCode(bytes[at + 11]))) throw error();
    fields.push({ name: zero < 0 ? name : name.subarray(0, zero), offset, size });
    offset += size;
  }
  if (offset !== width || fields.length > 255) throw error();
  const cpgEncoding = cpg !== undefined ? encodingOf(cpg) : undefined;
  const driver = bytes[29] === 0xcb ? 'windows-1253' : undefined;
  const ambiguous = (cpg !== undefined && !cpgEncoding) || (cpgEncoding && driver && cpgEncoding !== driver);
  const chosen = encoding && encoding !== 'auto' ? encoding
    : !ambiguous && (cpgEncoding || driver || (!bytes.subarray(32).some(value => value >= 128) && 'utf-8'));

  function read(label, limit = count) {
    const decoder = new TextDecoder(label, { fatal: true, ignoreBOM: true });
    const text = value => {
      const decoded = decoder.decode(value).replace(/[\x00 ]+$/g, '');
      if (/[\uFFFD\x00-\x1F\x7F-\x9F]/u.test(decoded)) throw new Error('Μη έγκυρο κείμενο DBF για ' + label + '.');
      return decoded;
    };
    const names = fields.map(field => text(field.name));
    if (names.some(name => !name) || new Set(names).size !== names.length) throw error();
    return Array.from({ length: Math.min(count, limit) }, (_, row) => {
      const at = start + width * row;
      if (bytes[at] === 42) return null;
      if (bytes[at] !== 32) throw error();
      return Object.fromEntries(fields.map(({ offset, size }, index) =>
        [names[index], text(bytes.subarray(at + offset, at + offset + size))]));
    });
  }
  if (!supported.includes(chosen)) {
    const previews = supported.map(label => {
      try { return [label, JSON.stringify(read(label, 3)).slice(0, 500)]; }
      catch { return [label, 'Μη έγκυρο δείγμα']; }
    });
    throw Object.assign(new Error('Αβέβαιη κωδικοποίηση DBF. Σύγκρινε την προεπισκόπηση και επίλεξε κωδικοποίηση.'), { previews });
  }
  try {
    return read(chosen);
  } catch (cause) {
    throw new Error('Το DBF δεν αποκωδικοποιήθηκε με ' + chosen + '. Έλεγξε την κωδικοποίηση και τη δομή.', { cause });
  }
}
