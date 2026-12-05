export type Align = 'left' | 'center' | 'right';

/** `tall` doubles the height only (same columns); `large` doubles width and height. */
export type TextSize = 'normal' | 'tall' | 'large';

export type Block =
  | {
      type: 'text';
      text: string;
      align?: Align;
      bold?: boolean;
      underline?: boolean;
      size?: TextSize;
    }
  /** Left text and right-aligned value on one line, e.g. "Total            80.00". */
  | { type: 'columns'; left: string; right: string; bold?: boolean }
  | { type: 'divider'; char?: string }
  | { type: 'qrcode'; data: string; /** Module size, 1–16. Default 5. */ size?: number }
  | { type: 'feed'; lines: number }
  /** Escape hatch: raw ESC/POS bytes. */
  | { type: 'raw'; bytes: number[] };

/** A printer-independent receipt. The same document prints on any ESC/POS printer. */
export type Receipt = {
  /** Characters per line in the normal font: 32 for 58 mm paper (SUNMI V/P series), 48 for 80 mm. Default 32. */
  columns?: number;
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
