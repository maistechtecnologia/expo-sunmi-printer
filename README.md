# expo-sunmi-printer

Thermal receipt printing for Expo and React Native on Android:

- **SUNMI built-in printers** (P2, V2, V2 Pro and other handhelds with an internal printer), no SUNMI SDK required.
- **Any Bluetooth ESC/POS printer** that is paired with the device (SPP).
- **A SUNMI device as a Bluetooth printer for other devices**, with the optional [bridge app](./bridge).

You describe a receipt once, as plain data, and the library turns it into ESC/POS commands for whichever printer you choose.

> Português: veja [README.pt-BR.md](./README.pt-BR.md).

> Not affiliated with or endorsed by SUNMI. "SUNMI" is a trademark of its owner and is used here only to describe compatibility.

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
| `text` | `text`, `align` (`left` \| `center` \| `right`), `bold`, `underline`, `size` (`normal` \| `tall` \| `large`), `font`. Long text wraps at word boundaries. |
| `columns` | `left`, `right`, `bold`, `font`. Right side is aligned to the paper edge. |
| `divider` | `char` (default `-`), `font` |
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
- **SUNMI built-in printers have no font B** (tested on the P2: they ignore `ESC M` and `ESC !`). When printing there, `print` uses font A and wraps at the font A width, so the layout stays intact. External Bluetooth printers usually support font B.
- Some 80 mm printers have a narrower printable area. Pass `columns` with the font A width (for example `columns: 42`); font B is derived from it.
- `paperColumns(paper, font)` returns the width, if you lay out text yourself.

SUNMI handhelds (V and P series) take 58 mm paper only. 80 mm applies to external Bluetooth printers and to devices with 80 mm printers.

## API

| Function | Description |
| --- | --- |
| `print(receipt, target?)` | Encodes and prints a receipt. |
| `printRaw(bytes, target?)` | Sends raw ESC/POS bytes. |
| `paperColumns(paper, font?)` | Characters per line for a paper width and font. |
| `encodeReceipt(receipt, options?)` | Returns the ESC/POS bytes without printing (useful for tests, previews or sending them elsewhere). `options.fontB: false` prints font B blocks in font A, for printers without font B. |
| `hasBuiltInPrinter()` | `true` on SUNMI devices with an internal printer. |
| `listPairedPrinters()` | Paired Bluetooth devices that may be printers (computers and audio devices are skipped). |
| `getDefaultTarget()` | `{ type: 'builtin' }` on SUNMI devices, otherwise `null`. |
| `requestBluetoothPermission()` | Asks for `BLUETOOTH_CONNECT` on Android 12+. The print functions call it for you. |
| `getDeviceInfo()` | Manufacturer, model, Android API level and whether it is a SUNMI device. |

Targets: `{ type: 'builtin' }` or `{ type: 'bluetooth', address, name? }`.

Errors from native code carry a `code`: `ERR_NO_BLUETOOTH`, `ERR_BLUETOOTH_OFF`, `ERR_NOT_PAIRED`, `ERR_INVALID_ADDRESS`, `ERR_INVALID_DATA`, `ERR_PRINT_FAILED`.

## Printing from another device through a SUNMI handheld

The [bridge app](./bridge) runs on the SUNMI device and makes it show up as a regular Bluetooth printer. Pair the other device with the SUNMI handheld and print to it with `{ type: 'bluetooth', address }`, from this library or from any app that prints ESC/POS over Bluetooth.

## How it works

SUNMI devices expose the internal printer as a virtual Bluetooth device named `InnerPrinter` (`00:11:22:33:44:55`) that accepts ESC/POS. The library writes to it over a Bluetooth socket, the same way it writes to external Bluetooth printers. No SUNMI SDK or AIDL binding is involved.

## Limitations

- **Android only.** iOS has no Bluetooth Classic (SPP) for regular apps.
- **ASCII text.** Accented characters are transliterated (`São Luís` → `Sao Luis`) so output is identical on every printer. Code page selection is planned.
- **No printer status.** Bluetooth SPP has no acknowledgement, so the library cannot report "out of paper". A successful call means the data was delivered.
- One job at a time per device; concurrent calls are queued.

## Tested devices

| Device | Android | Result |
| --- | --- | --- |
| SUNMI P2-EU (58 mm) | 7.1.1 (API 25) | Built-in printer: text, columns, bold, QR code |
| Lenovo Tab P11 Plus → SUNMI P2-EU via bridge | 12 (API 31) | Bluetooth printing through the bridge |

Reports for other devices are welcome.

## Development

```sh
npm install
npm run lint && npm test && npm run build

# example app (Android device connected over adb)
cd example
npm install
npx expo run:android
```

## License

MIT © MaisTech Tecnologia
