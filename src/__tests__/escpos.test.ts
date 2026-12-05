import { columns, encodeReceipt, paperColumns, toAscii, toBase64, wrapText } from '../escpos';

const dashes = (bytes: Uint8Array) => Array.from(bytes).filter((b) => b === 0x2d).length;

describe('toAscii', () => {
  it('transliterates accents and keeps ASCII', () => {
    expect(toAscii('São Luís — Açaí 1º')).toBe('Sao Luis - Acai 1o');
  });
  it('replaces unknown characters', () => {
    expect(toAscii('a😀b')).toBe('a?b');
  });
});

describe('wrapText', () => {
  it('breaks at spaces', () => {
    expect(wrapText('one two three four', 9)).toEqual(['one two', 'three', 'four']);
  });
  it('splits words longer than the line', () => {
    expect(wrapText('abcdefghij', 4)).toEqual(['abcd', 'efgh', 'ij']);
  });
  it('keeps explicit line breaks', () => {
    expect(wrapText('a\nb', 10)).toEqual(['a', 'b']);
  });
});

describe('columns', () => {
  it('pads to the exact width', () => {
    const line = columns('Total', '80.00', 32);
    expect(line).toHaveLength(32);
    expect(line.endsWith('80.00')).toBe(true);
  });
  it('truncates the left side when too long', () => {
    expect(columns('a very long description here', '9.99', 16)).toBe('a very long 9.99');
  });
});

describe('encodeReceipt', () => {
  it('starts with initialize and ends with feed', () => {
    const bytes = Array.from(encodeReceipt({ blocks: [{ type: 'text', text: 'Hi' }] }));
    expect(bytes.slice(0, 2)).toEqual([0x1b, 0x40]);
    expect(bytes.slice(-3)).toEqual([0x1b, 0x64, 4]);
    expect(bytes).toEqual(expect.arrayContaining([0x48, 0x69, 0x0a]));
  });
  it('draws a divider across all columns', () => {
    expect(dashes(encodeReceipt({ columns: 48, blocks: [{ type: 'divider' }] }))).toBe(48);
  });
  it('uses the paper preset for the line width', () => {
    expect(dashes(encodeReceipt({ blocks: [{ type: 'divider' }] }))).toBe(32);
    expect(dashes(encodeReceipt({ paper: '80mm', blocks: [{ type: 'divider' }] }))).toBe(48);
  });
  it('lets columns override the paper preset', () => {
    expect(
      dashes(encodeReceipt({ paper: '80mm', columns: 42, blocks: [{ type: 'divider' }] }))
    ).toBe(42);
  });
  it('fits more characters in font B and selects it with ESC M', () => {
    const bytes = encodeReceipt({ paper: '80mm', font: 'b', blocks: [{ type: 'divider' }] });
    expect(dashes(bytes)).toBe(64);
    expect(Array.from(bytes).slice(2, 5)).toEqual([0x1b, 0x4d, 1]);
  });
  it('lets a block override the receipt font', () => {
    const bytes = encodeReceipt({
      blocks: [{ type: 'divider', font: 'b' }, { type: 'divider' }],
    });
    expect(dashes(bytes)).toBe(42 + 32);
  });
  it('falls back to font A when the printer has no font B', () => {
    const bytes = encodeReceipt({ font: 'b', blocks: [{ type: 'divider' }] }, { fontB: false });
    expect(dashes(bytes)).toBe(32);
    const escM = Array.from(bytes).some((b, i, a) => b === 0x1b && a[i + 1] === 0x4d);
    expect(escM).toBe(false);
  });
  it('wraps text at the font B width', () => {
    const text = 'x'.repeat(42);
    const bytes = Array.from(encodeReceipt({ font: 'b', blocks: [{ type: 'text', text }] }));
    expect(bytes.filter((b) => b === 0x0a)).toHaveLength(1);
  });
  it('encodes the QR code length in the store command', () => {
    const bytes = Array.from(encodeReceipt({ blocks: [{ type: 'qrcode', data: 'abc' }] }));
    const i = bytes.findIndex((_, k) => bytes[k] === 0x1d && bytes[k + 6] === 0x50);
    expect(bytes.slice(i + 3, i + 5)).toEqual([6, 0]);
  });
  it('appends a cut when asked', () => {
    const bytes = Array.from(encodeReceipt({ blocks: [], cut: true }));
    expect(bytes.slice(-3)).toEqual([0x1d, 0x56, 0x01]);
  });
});

describe('paperColumns', () => {
  it('knows the common widths', () => {
    expect(paperColumns('58mm')).toBe(32);
    expect(paperColumns('58mm', 'b')).toBe(42);
    expect(paperColumns('80mm')).toBe(48);
    expect(paperColumns('80mm', 'b')).toBe(64);
  });
});

describe('toBase64', () => {
  it('matches the standard encoding', () => {
    expect(toBase64(Uint8Array.from([0x4d, 0x61, 0x6e]))).toBe('TWFu');
    expect(toBase64(Uint8Array.from([0x4d, 0x61]))).toBe('TWE=');
    expect(toBase64(Uint8Array.from([0x4d]))).toBe('TQ==');
  });
});
