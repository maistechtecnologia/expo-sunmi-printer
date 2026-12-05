export type Align = 'left' | 'center' | 'right';

/** `tall` doubles the height only (same columns); `large` doubles width and height. */
export type TextSize = 'normal' | 'tall' | 'large';

/** Paper width. Sets `columns` for you: 32 (58 mm) or 48 (80 mm) in font A. */
export type Paper = '58mm' | '80mm';

/**
 * Printer font. `a` is the standard 12×24 dot font; `b` is the condensed 9×17 font, which fits about
 * a third more characters per line (42 on 58 mm, 64 on 80 mm). SUNMI built-in printers have no
 * font B; `print` falls back to font A for them.
 */
export type Font = 'a' | 'b';

export type Block =
  | {
      type: 'text';
      text: string;
      align?: Align;
      bold?: boolean;
      underline?: boolean;
      size?: TextSize;
      /** Overrides the receipt font for this block. */
      font?: Font;
    }
  /** Left text and right-aligned value on one line, e.g. "Total            80.00". */
  | { type: 'columns'; left: string; right: string; bold?: boolean; font?: Font }
  | { type: 'divider'; char?: string; font?: Font }
  | { type: 'qrcode'; data: string; /** Module size, 1–16. Default 5. */ size?: number }
  | { type: 'feed'; lines: number }
  /** Escape hatch: raw ESC/POS bytes. */
  | { type: 'raw'; bytes: number[] };

/** A printer-independent receipt. The same document prints on any ESC/POS printer. */
export type Receipt = {
  /** Paper width preset. Default `58mm` (SUNMI V and P series). */
  paper?: Paper;
  /**
   * Characters per line in font A. Overrides `paper` for printers with a different printable
   * width, e.g. 42 on some 80 mm printers. Font B lines are derived from it (×4/3).
   */
  columns?: number;
  /** Default font for text, columns and dividers. Default `a`. */
  font?: Font;
  blocks: Block[];
  /** Blank lines at the end so the paper clears the printer. Default 4. */
  feedLines?: number;
  /** Sends a paper cut command at the end (printers with a cutter only). Default false. */
  cut?: boolean;
};

export type DeviceInfo = {
  manufacturer: string;
  model: string;
  sdkInt: number;
  isSunmi: boolean;
};

export type PairedDevice = { name: string; address: string };

/** Where a job goes. Without one, `print` uses the SUNMI built-in printer when available. */
export type Target = { type: 'builtin' } | { type: 'bluetooth'; address: string; name?: string };
