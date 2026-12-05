import { NativeModule, requireNativeModule } from 'expo';

import type { DeviceInfo, PairedDevice } from './types';

declare class ExpoSunmiPrinterModule extends NativeModule<Record<never, never>> {
  getDeviceInfo(): DeviceInfo;
  hasBuiltInPrinter(): Promise<boolean>;
  listPairedDevices(): Promise<PairedDevice[]>;
  /** `data`: ESC/POS bytes as base64. */
  printBuiltIn(data: string): Promise<void>;
  printBluetooth(address: string, data: string): Promise<void>;
}

export default requireNativeModule<ExpoSunmiPrinterModule>('ExpoSunmiPrinter');
