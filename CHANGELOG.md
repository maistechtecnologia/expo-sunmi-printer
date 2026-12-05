# Changelog

## 0.1.0 — unreleased

- `paper` (`58mm` / `80mm`) and `font` (`a` / `b`) options, per receipt or per block; `paperColumns` helper. SUNMI built-in printers have no font B, so `print` falls back to font A there.
- First version: receipts as data (`text`, `columns`, `divider`, `qrcode`, `feed`, `raw`) encoded to ESC/POS.
- Prints on SUNMI built-in printers and on paired Bluetooth (SPP) printers.
- Bridge app to use a SUNMI device as a Bluetooth printer for other devices.
