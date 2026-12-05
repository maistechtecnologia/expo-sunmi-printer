# Changelog

## 0.1.2 - 2026-12-05

- Fix Bluetooth printing on Android 12+ when only BLUETOOTH_CONNECT is granted.
- Skip discovery cancellation without BLUETOOTH_SCAN; paired printers do not require scanning.

## 0.1.1 - 2026-12-05

- Update npm documentation to reflect package availability.
- Add npm version, downloads, CI, and license badges to both READMEs.
- No runtime changes.

## 0.1.0 — unreleased

- Built-in printer goes through the official SUNMI printer SDK (`com.sunmi:printerlibrary` 1.0.24, Apache-2.0): accented text prints as is, each job runs as a transaction and `print` resolves only when the printer confirms it, with error codes such as `ERR_OUT_OF_PAPER`, `ERR_COVER_OPEN` and `ERR_OVERHEATED`. Without the SUNMI printer service, it falls back to ESC/POS over the virtual `InnerPrinter`.
- `getPrinterStatus()`: built-in printer state (paper, cover, temperature).
- `fontSize` on `text`, `columns` and `divider` blocks (built-in printer only). `font: 'b'` prints at size 18 there, so it fits 42 characters on 58 mm like font B does elsewhere.
- The built-in printer no longer needs `BLUETOOTH_CONNECT` unless it falls back to ESC/POS.
- `paper` (`58mm` / `80mm`) and `font` (`a` / `b`) options, per receipt or per block; `paperColumns` helper. SUNMI built-in printers have no font B, so `print` falls back to font A there.
- First version: receipts as data (`text`, `columns`, `divider`, `qrcode`, `feed`, `raw`) encoded to ESC/POS.
- Prints on SUNMI built-in printers and on paired Bluetooth (SPP) printers.
- Bridge app to use a SUNMI device as a Bluetooth printer for other devices.
