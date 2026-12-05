import type { Align, Block, Font, Paper, Receipt, TextSize } from './types';

const ESC = 0x1b;
const GS = 0x1d;

const TRANSLITERATION: Record<string, string> = {
  á: 'a',
  à: 'a',
  â: 'a',
  ã: 'a',
  ä: 'a',
  å: 'a',
  é: 'e',
  è: 'e',
  ê: 'e',
  ë: 'e',
  í: 'i',
  ì: 'i',
  î: 'i',
  ï: 'i',
  ó: 'o',
  ò: 'o',
  ô: 'o',
  õ: 'o',
  ö: 'o',
  ú: 'u',
  ù: 'u',
  û: 'u',
  ü: 'u',
  ç: 'c',
  ñ: 'n',
  ý: 'y',
  ÿ: 'y',
  Á: 'A',
  À: 'A',
  Â: 'A',
  Ã: 'A',
  Ä: 'A',
  Å: 'A',
  É: 'E',
  È: 'E',
  Ê: 'E',
  Ë: 'E',
  Í: 'I',
  Ì: 'I',
  Î: 'I',
  Ï: 'I',
  Ó: 'O',
  Ò: 'O',
  Ô: 'O',
  Õ: 'O',
  Ö: 'O',
  Ú: 'U',
  Ù: 'U',
  Û: 'U',
  Ü: 'U',
  Ç: 'C',
  Ñ: 'N',
  Ý: 'Y',
  ß: 'ss',
  æ: 'ae',
  Æ: 'AE',
  ø: 'o',
  Ø: 'O',
  œ: 'oe',
  Œ: 'OE',
  '–': '-',
  '—': '-',
  '“': '"',
  '”': '"',
  '‘': "'",
  '’': "'",
  '…': '...',
  º: 'o',
  ª: 'a',
  '°': 'o',
  '€': 'EUR',
};

/**
 * Converts text to printable ASCII. Code pages differ between printers; plain ASCII prints the
 * same everywhere. Unknown characters become "?".
 */
export function toAscii(text: string): string {
  let out = '';
  for (const ch of text) {
    const mapped = TRANSLITERATION[ch];
    if (mapped !== undefined) out += mapped;
    else {
      const code = ch.charCodeAt(0);
      out += code === 0x0a || (code >= 0x20 && code < 0x7f) ? ch : '?';
    }
  }
  return out;
}

/** Wraps text into lines of at most `width` characters, breaking at spaces when possible. */
export function wrapText(text: string, width: number): string[] {
  if (width < 1) throw new RangeError('width must be at least 1');
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let current = '';
    for (const word of paragraph.split(' ')) {
      let w = word;
      while (w.length > width) {
        if (current) {
          lines.push(current);
          current = '';
        }
        lines.push(w.slice(0, width));
        w = w.slice(width);
      }
      if (!current) current = w;
      else if (current.length + 1 + w.length <= width) current += ' ' + w;
      else {
        lines.push(current);
        current = w;
      }
    }
    lines.push(current);
  }
  return lines;
}

/** Left text and right text padded to exactly `width` characters. Left side is truncated if needed. */
export function columns(left: string, right: string, width: number): string {
  const gap = width - left.length - right.length;
  if (gap >= 1) return left + ' '.repeat(gap) + right;
  return left.slice(0, Math.max(0, width - right.length - 1)) + ' ' + right;
}

export const PAPER_COLUMNS: Record<Paper, number> = { '58mm': 32, '80mm': 48 };

/** Characters per line for a paper width and font: 58mm → 32 (a) / 42 (b); 80mm → 48 (a) / 64 (b). */
export function paperColumns(paper: Paper, font: Font = 'a'): number {
  return fontColumns(PAPER_COLUMNS[paper], font);
}

/** Font B glyphs are 9 dots wide instead of 12, so a line holds 4/3 as many characters. */
function fontColumns(columnsA: number, font: Font): number {
  return font === 'b' ? Math.floor((columnsA * 12) / 9) : columnsA;
}

type Layout = { columnsA: number; font: Font; fontB: boolean };

export type EncodeOptions = {
  /**
   * Whether the printer supports font B (`ESC M`). When `false`, font B blocks print in font A and
   * wrap at the font A width. `print` sets this for you: SUNMI built-in printers ignore `ESC M`.
   * Default `true`.
   */
  fontB?: boolean;
};

const ALIGN: Record<Align, number> = { left: 0, center: 1, right: 2 };
const SIZE: Record<TextSize, number> = { normal: 0x00, tall: 0x01, large: 0x11 };

class ByteWriter {
  readonly bytes: number[] = [];
  push(...values: number[]) {
    for (const v of values) this.bytes.push(v & 0xff);
  }
  text(t: string) {
    for (const ch of toAscii(t)) this.bytes.push(ch.charCodeAt(0));
  }
}

function selectFont(w: ByteWriter, layout: Layout, font: Font | undefined): number {
  if (!layout.fontB) return layout.columnsA;
  const f = font ?? layout.font;
  w.push(ESC, 0x4d, f === 'b' ? 1 : 0);
  return fontColumns(layout.columnsA, f);
}

function encodeBlock(w: ByteWriter, block: Block, layout: Layout) {
  switch (block.type) {
    case 'text': {
      const cols = selectFont(w, layout, block.font);
      const size = block.size ?? 'normal';
      const width = size === 'large' ? Math.floor(cols / 2) : cols;
      w.push(ESC, 0x61, ALIGN[block.align ?? 'left']);
      w.push(GS, 0x21, SIZE[size]);
      if (block.bold) w.push(ESC, 0x45, 1);
      if (block.underline) w.push(ESC, 0x2d, 1);
      for (const line of wrapText(toAscii(block.text), width)) w.text(line + '\n');
      if (block.underline) w.push(ESC, 0x2d, 0);
      if (block.bold) w.push(ESC, 0x45, 0);
      w.push(GS, 0x21, 0x00);
      w.push(ESC, 0x61, 0);
      return;
    }
    case 'columns': {
      const cols = selectFont(w, layout, block.font);
      if (block.bold) w.push(ESC, 0x45, 1);
      w.text(columns(toAscii(block.left), toAscii(block.right), cols) + '\n');
      if (block.bold) w.push(ESC, 0x45, 0);
      return;
    }
    case 'divider': {
      const cols = selectFont(w, layout, block.font);
      w.text(
        toAscii(block.char ?? '-')
          .slice(0, 1)
          .repeat(cols) + '\n'
      );
      return;
    }
    case 'qrcode': {
      const data = toAscii(block.data);
      const len = data.length + 3;
      if (len > 0xffff) throw new RangeError('QR code data is too long');
      const size = Math.min(16, Math.max(1, Math.round(block.size ?? 5)));
      w.push(ESC, 0x61, 1);
      w.push(GS, 0x28, 0x6b, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00); // model 2
      w.push(GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x43, size);
      w.push(GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x45, 0x31); // error correction M
      w.push(GS, 0x28, 0x6b, len & 0xff, (len >> 8) & 0xff, 0x31, 0x50, 0x30);
      w.text(data);
      w.push(GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x51, 0x30); // print
      w.push(0x0a);
      w.push(ESC, 0x61, 0);
      return;
    }
    case 'feed':
      w.push(ESC, 0x64, Math.min(255, Math.max(0, Math.round(block.lines))));
      return;
    case 'raw':
      w.push(...block.bytes);
  }
}

/** Encodes a receipt as ESC/POS commands. */
export function encodeReceipt(receipt: Receipt, options: EncodeOptions = {}): Uint8Array {
  const columnsA = receipt.columns ?? PAPER_COLUMNS[receipt.paper ?? '58mm'];
  if (!Number.isInteger(columnsA) || columnsA < 8) {
    throw new RangeError('columns must be an integer >= 8');
  }
  const layout: Layout = { columnsA, font: receipt.font ?? 'a', fontB: options.fontB ?? true };
  const w = new ByteWriter();
  w.push(ESC, 0x40); // initialize
  for (const block of receipt.blocks) encodeBlock(w, block, layout);
  if (layout.fontB) w.push(ESC, 0x4d, 0); // back to font A for whatever prints next
  w.push(ESC, 0x64, Math.min(255, Math.max(0, receipt.feedLines ?? 4)));
  if (receipt.cut) w.push(GS, 0x56, 0x01); // partial cut
  return Uint8Array.from(w.bytes);
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Base64 without relying on `btoa`/`Buffer`, which vary between JS engines. */
export function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]!;
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    out += B64[a >> 2]! + B64[((a & 3) << 4) | ((b ?? 0) >> 4)]!;
    out += b === undefined ? '=' : B64[((b & 15) << 2) | ((c ?? 0) >> 6)]!;
    out += c === undefined ? '=' : B64[c & 63]!;
  }
  return out;
}
