export type Align = 'left' | 'center' | 'right';

/** `tall` doubles the height only (same columns); `large` doubles width and height. */
export type TextSize = 'normal' | 'tall' | 'large';

/** Paper width. Sets `columns` for you: 32 (58 mm) or 48 (80 mm) in font A. */
export type Paper = '58mm' | '80mm';

/**
 * Printer font. `a` is the standard 12×24 dot font; `b` is the condensed 9×17 font, which fits about
 * a third more characters per line (42 on 58 mm, 64 on 80 mm). SUNMI built-in printers have no
 * font B: through the SUNMI printer service `b` prints at font size 18, which fits the same number
 * of characters; through ESC/POS it falls back to font A.
 */
export type Font = 'a' | 'b';

/**
 * Glyph height in dots, 8 to 96, for the SUNMI built-in printer when the SUNMI printer service is
 * available. Default 24 (font A: 32 characters per line on 58 mm). Characters are half as wide as
 * they are tall, so a line holds `columns × 24 / fontSize` characters, e.g. 18 → 42 on 58 mm.
 * Ignored by Bluetooth printers and by the ESC/POS fallback.
 */
export type FontSize = number;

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
      /** Font size in dots, SUNMI built-in printer only (see `FontSize`). Overrides `font`. */
      fontSize?: FontSize;
    }
  /** Left text and right-aligned value on one line, e.g. "Total            80.00". */
  | {
      type: 'columns';
      left: string;
      right: string;
      bold?: boolean;
      font?: Font;
      fontSize?: FontSize;
    }
  | { type: 'divider'; char?: string; font?: Font; fontSize?: FontSize }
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

/** State of the SUNMI built-in printer. `unavailable`: no SUNMI printer service on this device. */
export type PrinterState =
  | 'ready'
  | 'initializing'
  | 'error'
  | 'out-of-paper'
  | 'overheated'
  | 'cover-open'
  | 'cutter-error'
  | 'black-mark-not-found'
  | 'no-printer'
  | 'firmware-update-failed'
  | 'unknown'
  | 'unavailable';

export type PrinterStatus = {
  state: PrinterState;
  /** Raw code from the SUNMI printer service (`updatePrinterState`); -1 when unavailable. */
  code: number;
  /** `true` when a job can be printed now. */
  ready: boolean;
};

/** `code` of errors thrown by `print` and `printRaw`. */
export type PrinterErrorCode =
  | 'ERR_NO_BLUETOOTH'
  | 'ERR_BLUETOOTH_OFF'
  | 'ERR_INVALID_ADDRESS'
  | 'ERR_NOT_PAIRED'
  | 'ERR_INVALID_DATA'
  | 'ERR_OUT_OF_PAPER'
  | 'ERR_COVER_OPEN'
  | 'ERR_OVERHEATED'
  | 'ERR_NO_PRINTER'
  | 'ERR_PRINTER_ERROR'
  | 'ERR_PRINT_FAILED'
  | 'ERR_PRINT_TIMEOUT';
