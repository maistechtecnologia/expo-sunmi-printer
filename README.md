# expo-sunmi-printer

[![npm version](https://img.shields.io/npm/v/@maistechtecnologia/expo-sunmi-printer)](https://www.npmjs.com/package/@maistechtecnologia/expo-sunmi-printer)
[![npm downloads](https://img.shields.io/npm/dm/@maistechtecnologia/expo-sunmi-printer)](https://www.npmjs.com/package/@maistechtecnologia/expo-sunmi-printer)
[![CI](https://github.com/maistechtecnologia/expo-sunmi-printer/actions/workflows/ci.yml/badge.svg)](https://github.com/maistechtecnologia/expo-sunmi-printer/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

Thermal receipt printing for Expo and React Native on Android:

- **SUNMI built-in printers** (P2, V2, V2 Pro and other handhelds with an internal printer), through the official SUNMI printer service: accented text, free font sizes, printer status and a real print confirmation.
- **Any Bluetooth ESC/POS printer** that is paired with the device (SPP).
- **A SUNMI device as a Bluetooth printer for other devices**, with the optional [bridge app](./bridge).

You describe a receipt once, as plain data, and the library prints it on whichever printer you choose: through the SUNMI printer service on the built-in printer, as ESC/POS commands on Bluetooth printers.

> Português: veja [README.pt-BR.md](./README.pt-BR.md).

> Not affiliated with or endorsed by SUNMI. "SUNMI" is a trademark of its owner and is used here only to describe compatibility.

## Project status

Open source under the MIT license. Contributions and printer compatibility reports
are welcome; see [Contributing](./CONTRIBUTING.md).

Version **0.1.0** is available on [npm](https://www.npmjs.com/package/@maistechtecnologia/expo-sunmi-printer)
under the `@maistechtecnologia` organization. Install it with the command below.
To work on the library, follow the [development setup](./CONTRIBUTING.md#set-up).

Development baseline: Expo SDK 58 / React Native 0.88. Other versions have not yet
been verified. Hardware compatibility is limited to the reports listed below.

## Install

```sh
npx expo install @maistechtecnologia/expo-sunmi-printer
```

This package has native code, so it does not run in Expo Go. Use a [development build](https://docs.expo.dev/develop/development-builds/introduction/) or `npx expo prebuild`.

## Quick start

```ts
import { print } from '@maistechtecnologia/expo-sunmi-printer';

await print({
  paper: '58mm', // or '80mm'
  blocks: [
    { type: 'text', text: 'DEMO BURGER CO.', align: 'center', bold: true, size: 'large' },
    { type: 'divider' },
    { type: 'columns', left: '2 x Cheeseburger', right: '15.80' },
    { type: 'columns', left: 'TOTAL', right: '15.80', bold: true },
    { type: 'qrcode', data: 'https://example.com/order/42' },
  ],
});
```

Without a target, `print` uses the built-in printer on SUNMI devices. To print on a Bluetooth printer:

```ts
import { listPairedPrinters, print } from '@maistechtecnologia/expo-sunmi-printer';

const [printer] = await listPairedPrinters();
await print(receipt, { type: 'bluetooth', address: printer.address });
```

## Receipt blocks

| Block | Fields |
| --- | --- |
| `text` | `text`, `align` (`left` \| `center` \| `right`), `bold`, `underline`, `size` (`normal` \| `tall` \| `large`), `font`, `fontSize`. Long text wraps at word boundaries. |
| `columns` | `left`, `right`, `bold`, `font`, `fontSize`. Right side is aligned to the paper edge. |
| `divider` | `char` (default `-`), `font`, `fontSize` |
| `qrcode` | `data`, `size` (1–16, default 5) |
| `feed` | `lines` |
| `raw` | `bytes`: raw ESC/POS, for anything not covered above |

`Receipt` options: `paper`, `columns`, `font`, `feedLines` at the end (default 4) and `cut` (default `false`, only for printers with a cutter).

## Paper sizes and fonts

| `paper` | Font A (default) | Font B (`font: 'b'`) |
| --- | --- | --- |
| `58mm` (default) | 32 characters | 42 characters |
| `80mm` | 48 characters | 64 characters |

- Line wrapping, column alignment, dividers and `large` text all follow the width.
- Font B is a condensed font: more text per line, smaller print. Set it for the whole receipt (`font: 'b'`) or per block.
- **SUNMI built-in printers have no font B** (tested on the P2: they ignore `ESC M` and `ESC !`). Through the SUNMI printer service, `font: 'b'` prints at font size 18, which fits the same 42 characters on 58 mm. Without the service (ESC/POS fallback), font B blocks print in font A and wrap at the font A width. External Bluetooth printers usually support font B.
- **`fontSize`** (built-in printer only): glyph height in dots, 8 to 96, default 24. A line holds `columns × 24 / fontSize` characters: 16 → 48, 18 → 42, 32 → 24 on 58 mm. It overrides `font`, and `size: 'large'` doubles it. Bluetooth printers and the ESC/POS fallback ignore it.
- Some 80 mm printers have a narrower printable area. Pass `columns` with the font A width (for example `columns: 42`); font B is derived from it.
- `paperColumns(paper, font)` returns the width, if you lay out text yourself.

SUNMI handhelds (V and P series) take 58 mm paper only. 80 mm applies to external Bluetooth printers and to devices with 80 mm printers.

## API

| Function | Description |
| --- | --- |
| `print(receipt, target?)` | Prints a receipt. On the built-in printer it resolves once the printer confirms the job. |
| `printRaw(bytes, target?)` | Sends raw ESC/POS bytes. |
| `getPrinterStatus()` | Built-in printer state: `{ state, code, ready }`, where `state` is `ready`, `out-of-paper`, `cover-open`, `overheated`, `initializing`, `error`, `cutter-error`, `no-printer`, … or `unavailable` without the SUNMI printer service. |
| `paperColumns(paper, font?)` | Characters per line for a paper width and font. |
| `encodeReceipt(receipt, options?)` | Returns the ESC/POS bytes without printing (useful for tests, previews or sending them elsewhere). `options.fontB: false` prints font B blocks in font A, for printers without font B. |
| `hasBuiltInPrinter()` | `true` on SUNMI devices with an internal printer. |
| `listPairedPrinters()` | Paired Bluetooth devices that may be printers (computers and audio devices are skipped). |
| `getDefaultTarget()` | `{ type: 'builtin' }` on SUNMI devices, otherwise `null`. |
| `requestBluetoothPermission()` | Asks for `BLUETOOTH_CONNECT` on Android 12+. The print functions call it for you when they need Bluetooth (the built-in printer needs it only for the ESC/POS fallback). |
| `getDeviceInfo()` | Manufacturer, model, Android API level and whether it is a SUNMI device. |

Targets: `{ type: 'builtin' }` or `{ type: 'bluetooth', address, name? }`.

Errors from native code carry a `code` (type `PrinterErrorCode`):

- Built-in printer: `ERR_OUT_OF_PAPER`, `ERR_COVER_OPEN`, `ERR_OVERHEATED`, `ERR_NO_PRINTER`, `ERR_PRINTER_ERROR` (checked before printing), `ERR_PRINT_FAILED` (reported by the printer, with the SUNMI code in the message), `ERR_PRINT_TIMEOUT` (no confirmation within 60 s).
- Bluetooth: `ERR_NO_BLUETOOTH`, `ERR_BLUETOOTH_OFF`, `ERR_NOT_PAIRED`, `ERR_INVALID_ADDRESS`, `ERR_PRINT_FAILED`.
- Both: `ERR_INVALID_DATA`.

```ts
try {
  await print(receipt);
} catch (e) {
  if ((e as { code?: string }).code === 'ERR_OUT_OF_PAPER') alert('Load paper and try again.');
}
```

## Printing from another device through a SUNMI handheld

The [bridge app](./bridge) runs on the SUNMI device and makes it show up as a regular Bluetooth printer. Pair the other device with the SUNMI handheld and print to it with `{ type: 'bluetooth', address }`, from this library or from any app that prints ESC/POS over Bluetooth.

## How it works

- **Built-in printer:** the library binds to the SUNMI printer service (`woyou.aidlservice.jiuiv5`) with the official [SUNMI printer SDK](https://central.sonatype.com/artifact/com.sunmi/printerlibrary) (`com.sunmi:printerlibrary`, Apache-2.0). Each receipt runs as one transaction: text goes as Unicode, and the promise settles with the printer's own result.
- **Fallback:** if the service is missing (or does not answer within 3 s), the library writes ESC/POS to the virtual Bluetooth device `InnerPrinter` (`00:11:22:33:44:55`) that SUNMI devices expose, like on the first versions.
- **Bluetooth printers:** ESC/POS over a Bluetooth (SPP) socket.

## Limitations

- **Android only.** iOS has no Bluetooth Classic (SPP) for regular apps.
- **ASCII text on ESC/POS.** On Bluetooth printers and on the built-in printer's ESC/POS fallback, accented characters are transliterated (`São Luís` → `Sao Luis`) so output is identical on every printer. Code page selection is planned. The built-in printer prints accents as is through the SUNMI printer service.
- **Status and confirmation on the built-in printer only.** Bluetooth SPP has no acknowledgement, so for Bluetooth printers (and the ESC/POS fallback) a successful call means the data was delivered, not printed, and `getPrinterStatus()` does not apply.
- **`fontSize` on the built-in printer only.** ESC/POS printers have fixed fonts (A, B and the `size` multipliers).
- Text width assumes Latin characters, which are half as wide as they are tall. CJK characters are twice as wide and wrap later than they should.
- One job at a time per device; concurrent calls are queued.

## Tested devices

| Device | Android | Result |
| --- | --- | --- |
| SUNMI P2-EU (58 mm), printer service 4.14.5 | 7.1.1 (API 25) | Built-in printer through the SUNMI SDK: accented text, `fontSize` 16/18/32, tall and large text, columns, bold, QR code, printer status, print confirmation |
| Lenovo Tab P11 Plus → SUNMI P2-EU via bridge | 12 (API 31) | Bluetooth printing through the bridge |

Reports for other devices are welcome.

## Development

```sh
npm install
npm run lint && npm run typecheck && npm test && npm run build

# example app (Android device connected over adb)
cd example
npm install
npx expo run:android
```

## License

MIT © MaisTech Tecnologia
