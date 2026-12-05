import { NativeModule, requireNativeModule } from 'expo';

import type { BuiltInOp } from './builtin';
import type { DeviceInfo, PairedDevice, PrinterStatus } from './types';

declare class ExpoSunmiPrinterModule extends NativeModule<Record<never, never>> {
  getDeviceInfo(): DeviceInfo;
  /** Via the virtual Bluetooth printer (InnerPrinter). Needs BLUETOOTH_CONNECT on Android 12+. */
  hasBuiltInPrinter(): Promise<boolean>;
  isPrinterServiceAvailable(): Promise<boolean>;
  getPrinterStatus(): Promise<PrinterStatus>;
  /** Rejects with `ERR_SERVICE_UNAVAILABLE` when the SUNMI printer service is missing. */
  printBuiltInJob(ops: BuiltInOp[]): Promise<void>;
  listPairedDevices(): Promise<PairedDevice[]>;
  /** `data`: ESC/POS bytes as base64. */
  printBuiltIn(data: string): Promise<void>;
  printBluetooth(address: string, data: string): Promise<void>;
}

export default requireNativeModule<ExpoSunmiPrinterModule>('ExpoSunmiPrinter');
