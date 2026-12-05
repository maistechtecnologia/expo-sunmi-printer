import { PermissionsAndroid, Platform } from 'react-native';

import NativeModule from './ExpoSunmiPrinterModule';
import { type BuiltInOp, planBuiltInJob } from './builtin';
import { encodeReceipt, toBase64 } from './escpos';
import type { DeviceInfo, PairedDevice, PrinterStatus, Receipt, Target } from './types';

export * from './types';
export type { EncodeOptions } from './escpos';
export { encodeReceipt, paperColumns, toAscii, wrapText, columns, toBase64 } from './escpos';

export function getDeviceInfo(): DeviceInfo {
  return NativeModule.getDeviceInfo();
}

/**
 * Android 12+ needs BLUETOOTH_CONNECT to talk to paired devices. The SUNMI built-in printer only
 * needs it when the SUNMI printer service is missing and printing falls back to ESC/POS.
 */
export async function requestBluetoothPermission(): Promise<boolean> {
  if (Platform.OS !== 'android' || (Platform.Version as number) < 31) return true;
  const permission = PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT;
  if (await PermissionsAndroid.check(permission)) return true;
  return (await PermissionsAndroid.request(permission)) === PermissionsAndroid.RESULTS.GRANTED;
}

async function ensurePermission() {
  if (!(await requestBluetoothPermission())) {
    throw new Error('Bluetooth permission denied.');
  }
}

/** True on SUNMI devices whose built-in printer is available. */
export async function hasBuiltInPrinter(): Promise<boolean> {
  if (await NativeModule.isPrinterServiceAvailable()) return true;
  await ensurePermission();
  return NativeModule.hasBuiltInPrinter();
}

/**
 * State of the SUNMI built-in printer (paper, cover, temperature), read from the SUNMI printer
 * service. `state` is `unavailable` on devices without it. Bluetooth printers report no state.
 */
export async function getPrinterStatus(): Promise<PrinterStatus> {
  return NativeModule.getPrinterStatus();
}

export async function listPairedPrinters(): Promise<PairedDevice[]> {
  await ensurePermission();
  return NativeModule.listPairedDevices();
}

/** The built-in printer on SUNMI devices; `null` elsewhere (pick a paired printer instead). */
export async function getDefaultTarget(): Promise<Target | null> {
  return (await hasBuiltInPrinter()) ? { type: 'builtin' } : null;
}

async function resolveTarget(target?: Target): Promise<Target> {
  const resolved = target ?? (await getDefaultTarget());
  if (!resolved) throw new Error('No built-in printer found: pass a Bluetooth target.');
  return resolved;
}

const isServiceUnavailable = (e: unknown) =>
  (e as { code?: unknown } | null)?.code === 'ERR_SERVICE_UNAVAILABLE';

/**
 * Built-in printer: runs `ops` through the SUNMI printer service, which confirms the job. Without
 * the service, sends the ESC/POS `fallback` to the virtual Bluetooth printer instead.
 */
async function printBuiltIn(ops: BuiltInOp[], fallback: () => Uint8Array): Promise<void> {
  try {
    await NativeModule.printBuiltInJob(ops);
  } catch (e) {
    if (!isServiceUnavailable(e)) throw e;
    await ensurePermission();
    await NativeModule.printBuiltIn(toBase64(fallback()));
  }
}

async function printBluetooth(address: string, bytes: Uint8Array): Promise<void> {
  await ensurePermission();
  await NativeModule.printBluetooth(address, toBase64(bytes));
}

/** Sends raw ESC/POS bytes. */
export async function printRaw(bytes: Uint8Array, target?: Target): Promise<void> {
  const resolved = await resolveTarget(target);
  if (resolved.type === 'builtin') {
    await printBuiltIn([{ type: 'raw', data: toBase64(bytes) }], () => bytes);
  } else {
    await printBluetooth(resolved.address, bytes);
  }
}

/**
 * Prints a receipt. Without a target, uses the SUNMI built-in printer.
 *
 * On the built-in printer it goes through the SUNMI printer service: accents print as is,
 * `fontSize` applies, and the promise resolves once the printer confirms the job (or rejects with
 * a `PrinterErrorCode`, e.g. `ERR_OUT_OF_PAPER`). Devices without the service get ESC/POS, where
 * text is transliterated to ASCII and font B prints in font A.
 */
export async function print(receipt: Receipt, target?: Target): Promise<void> {
  const resolved = await resolveTarget(target);
  if (resolved.type === 'builtin') {
    await printBuiltIn(planBuiltInJob(receipt), () => encodeReceipt(receipt, { fontB: false }));
  } else {
    await printBluetooth(resolved.address, encodeReceipt(receipt));
  }
}
