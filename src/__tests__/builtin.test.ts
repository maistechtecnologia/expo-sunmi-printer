import { planBuiltInJob } from '../builtin';
import type { BuiltInOp } from '../builtin';

const textOps = (ops: BuiltInOp[]) =>
  ops.filter((o): o is Extract<BuiltInOp, { type: 'text' }> => o.type === 'text');

describe('planBuiltInJob', () => {
  it('keeps accents (no transliteration)', () => {
    const [op] = textOps(
      planBuiltInJob({ blocks: [{ type: 'text', text: 'São Luís — Açaí 1º' }] })
    );
    expect(op!.text).toBe('São Luís — Açaí 1º\n');
    expect(op!.fontSize).toBe(24);
  });

  it('ends with the feed lines and an optional cut', () => {
    expect(planBuiltInJob({ blocks: [] })).toEqual([{ type: 'feed', lines: 4 }]);
    expect(planBuiltInJob({ blocks: [], feedLines: 2, cut: true })).toEqual([
      { type: 'feed', lines: 2 },
      { type: 'cut' },
    ]);
  });

  it('maps font B to size 18 with 42 characters per line on 58 mm', () => {
    const [op] = textOps(planBuiltInJob({ font: 'b', blocks: [{ type: 'divider' }] }));
    expect(op!.fontSize).toBe(18);
    expect(op!.text).toBe('-'.repeat(42) + '\n');
  });

  it('lets fontSize override the font and set the line width', () => {
    const [a, b] = textOps(
      planBuiltInJob({
        paper: '80mm',
        font: 'b',
        blocks: [
          { type: 'divider', fontSize: 32 },
          { type: 'columns', left: 'Total', right: '9.99', fontSize: 16 },
        ],
      })
    );
    expect(a!.text).toBe('-'.repeat(36) + '\n');
    expect(b!.fontSize).toBe(16);
    expect(b!.text).toHaveLength(72 + 1);
  });

  it('wraps text at the width of its font size', () => {
    const [op] = textOps(
      planBuiltInJob({ blocks: [{ type: 'text', text: 'abcdefghij'.repeat(5), fontSize: 18 }] })
    );
    expect(op!.text.split('\n')[0]).toHaveLength(42);
  });

  it('doubles the font size for large text and marks tall text', () => {
    const [large, tall] = textOps(
      planBuiltInJob({
        blocks: [
          { type: 'text', text: 'Big', size: 'large', align: 'center', bold: true },
          { type: 'text', text: 'Tall', size: 'tall', underline: true },
        ],
      })
    );
    expect(large).toMatchObject({ fontSize: 48, align: 1, bold: true, tall: false });
    expect(tall).toMatchObject({ fontSize: 24, align: 0, underline: true, tall: true });
  });

  it('passes QR codes, feeds and raw bytes through', () => {
    expect(
      planBuiltInJob({
        blocks: [
          { type: 'qrcode', data: 'ação', size: 30 },
          { type: 'feed', lines: 2 },
          { type: 'raw', bytes: [0x1b, 0x40] },
        ],
        feedLines: 0,
      })
    ).toEqual([
      { type: 'qrcode', data: 'ação', size: 16 },
      { type: 'feed', lines: 2 },
      { type: 'raw', data: 'G0A=' },
      { type: 'feed', lines: 0 },
    ]);
  });

  it('rejects an invalid font size', () => {
    expect(() => planBuiltInJob({ blocks: [{ type: 'text', text: 'x', fontSize: 4 }] })).toThrow(
      RangeError
    );
  });
});
