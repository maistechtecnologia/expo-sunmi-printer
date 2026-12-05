import { PermissionsAndroid, Platform } from 'react-native';

import NativeModule from './ExpoSunmiPrinterModule';
import { encodeReceipt, toBase64 } from './escpos';
import type { DeviceInfo, PairedDevice, Receipt, Target } from './types';

export * from './types';
export { encodeReceipt, paperColumns, toAscii, wrapText, columns, toBase64 } from './escpos';

export function getDeviceInfo(): DeviceInfo {
  return NativeModule.getDeviceInfo();
}

/** Android 12+ needs BLUETOOTH_CONNECT to talk to paired devices, including the SUNMI built-in printer. */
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
  await ensurePermission();
  return NativeModule.hasBuiltInPrinter();
}

export async function listPairedPrinters(): Promise<PairedDevice[]> {
  await ensurePermission();
  return NativeModule.listPairedDevices();
}

/** The built-in printer on SUNMI devices; `null` elsewhere (pick a paired printer instead). */
export async function getDefaultTarget(): Promise<Target | null> {
  return (await hasBuiltInPrinter()) ? { type: 'builtin' } : null;
}

/** Sends raw ESC/POS bytes. */
export async function printRaw(bytes: Uint8Array, target?: Target): Promise<void> {
  await ensurePermission();
  const resolved = target ?? (await getDefaultTarget());
  if (!resolved) throw new Error('No built-in printer found: pass a Bluetooth target.');
  const data = toBase64(bytes);
  if (resolved.type === 'builtin') await NativeModule.printBuiltIn(data);
  else await NativeModule.printBluetooth(resolved.address, data);
}

/** Prints a receipt. Without a target, uses the SUNMI built-in printer. */
export function print(receipt: Receipt, target?: Target): Promise<void> {
  return printRaw(encodeReceipt(receipt), target);
}
