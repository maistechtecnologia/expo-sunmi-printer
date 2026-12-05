import { columns, PAPER_COLUMNS, toBase64, wrapText } from './escpos';
import type { Align, Block, Font, FontSize, Receipt } from './types';

/** One step of a job for the SUNMI printer service. Run by `BuiltInPrinter.kt`. */
export type BuiltInOp =
  | {
      type: 'text';
      /** Unicode text, already wrapped, ending with a line break. */
      text: string;
      /** 0 left, 1 center, 2 right. */
      align: 0 | 1 | 2;
      bold: boolean;
      underline: boolean;
      fontSize: number;
      /** Double height, same width. */
      tall: boolean;
    }
  | { type: 'qrcode'; data: string; size: number }
  | { type: 'feed'; lines: number }
  /** ESC/POS bytes as base64. */
  | { type: 'raw'; data: string }
  | { type: 'cut' };

export const DEFAULT_FONT_SIZE = 24;
/** Fits the font B line width (42 characters on 58 mm). */
export const FONT_B_SIZE = 18;

const ALIGN: Record<Align, 0 | 1 | 2> = { left: 0, center: 1, right: 2 };

function resolveFontSize(fontSize: FontSize | undefined, font: Font): number {
  if (fontSize === undefined) return font === 'b' ? FONT_B_SIZE : DEFAULT_FONT_SIZE;
  if (!Number.isFinite(fontSize) || fontSize < 8 || fontSize > 96) {
    throw new RangeError('fontSize must be a number from 8 to 96');
  }
  return fontSize;
}

/** Characters per line: glyphs are half as wide as they are tall. */
function lineWidth(columnsA: number, fontSize: number): number {
  return Math.max(1, Math.floor((columnsA * DEFAULT_FONT_SIZE) / fontSize));
}

type Layout = { columnsA: number; font: Font };

function text(
  t: string,
  fontSize: number,
  options: { align?: Align; bold?: boolean; underline?: boolean; tall?: boolean } = {}
): BuiltInOp {
  return {
    type: 'text',
    text: t,
    align: ALIGN[options.align ?? 'left'],
    bold: options.bold ?? false,
    underline: options.underline ?? false,
    fontSize,
    tall: options.tall ?? false,
  };
}

function planBlock(block: Block, layout: Layout): BuiltInOp {
  switch (block.type) {
    case 'text': {
      const base = resolveFontSize(block.fontSize, block.font ?? layout.font);
      const size = block.size ?? 'normal';
      // `large` doubles width and height: twice the font size.
      const fontSize = size === 'large' ? base * 2 : base;
      const lines = wrapText(block.text, lineWidth(layout.columnsA, fontSize));
      return text(lines.join('\n') + '\n', fontSize, {
        align: block.align,
        bold: block.bold,
        underline: block.underline,
        tall: size === 'tall',
      });
    }
    case 'columns': {
      const fontSize = resolveFontSize(block.fontSize, block.font ?? layout.font);
      const line = columns(block.left, block.right, lineWidth(layout.columnsA, fontSize));
      return text(line + '\n', fontSize, { bold: block.bold });
    }
    case 'divider': {
      const fontSize = resolveFontSize(block.fontSize, block.font ?? layout.font);
      const char = Array.from(block.char ?? '-')[0] ?? '-';
      return text(char.repeat(lineWidth(layout.columnsA, fontSize)) + '\n', fontSize);
    }
    case 'qrcode':
      return {
        type: 'qrcode',
        data: block.data,
        size: Math.min(16, Math.max(1, Math.round(block.size ?? 5))),
      };
    case 'feed':
      return { type: 'feed', lines: Math.min(255, Math.max(0, Math.round(block.lines))) };
    case 'raw':
      return { type: 'raw', data: toBase64(Uint8Array.from(block.bytes)) };
  }
}

/**
 * Turns a receipt into a job for the SUNMI printer service. Same layout as `encodeReceipt`, but
 * text stays Unicode (accents print as is) and `fontSize` / font B map to real font sizes.
 */
export function planBuiltInJob(receipt: Receipt): BuiltInOp[] {
  const columnsA = receipt.columns ?? PAPER_COLUMNS[receipt.paper ?? '58mm'];
  if (!Number.isInteger(columnsA) || columnsA < 8) {
    throw new RangeError('columns must be an integer >= 8');
  }
  const layout: Layout = { columnsA, font: receipt.font ?? 'a' };
  const ops = receipt.blocks.map((block) => planBlock(block, layout));
  ops.push({ type: 'feed', lines: Math.min(255, Math.max(0, receipt.feedLines ?? 4)) });
  if (receipt.cut) ops.push({ type: 'cut' });
  return ops;
}
