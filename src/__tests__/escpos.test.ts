import { columns, encodeReceipt, toAscii, toBase64, wrapText } from '../escpos';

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
    const bytes = encodeReceipt({ columns: 48, blocks: [{ type: 'divider' }], feedLines: 0 });
    const dashes = Array.from(bytes).filter((b) => b === 0x2d).length;
    expect(dashes).toBe(48);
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

describe('toBase64', () => {
  it('matches the standard encoding', () => {
    expect(toBase64(Uint8Array.from([0x4d, 0x61, 0x6e]))).toBe('TWFu');
    expect(toBase64(Uint8Array.from([0x4d, 0x61]))).toBe('TWE=');
    expect(toBase64(Uint8Array.from([0x4d]))).toBe('TQ==');
  });
});
