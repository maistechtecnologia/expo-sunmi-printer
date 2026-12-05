import NativeModule from '../ExpoSunmiPrinterModule';
import { print, printRaw } from '../index';

jest.mock('../ExpoSunmiPrinterModule', () => ({
  __esModule: true,
  default: {
    printBuiltInJob: jest.fn(),
    printBuiltIn: jest.fn(),
    printBluetooth: jest.fn(),
    isPrinterServiceAvailable: jest.fn(),
    hasBuiltInPrinter: jest.fn(),
  },
}));

const native = NativeModule as unknown as Record<string, jest.Mock>;
const unavailable = Object.assign(new Error('no service'), { code: 'ERR_SERVICE_UNAVAILABLE' });

beforeEach(() => jest.clearAllMocks());

describe('print on the built-in printer', () => {
  it('uses the SUNMI printer service when available', async () => {
    native.printBuiltInJob!.mockResolvedValue(undefined);
    await print({ blocks: [{ type: 'text', text: 'Açaí' }] }, { type: 'builtin' });
    expect(native.printBuiltInJob!.mock.calls[0][0][0]).toMatchObject({ text: 'Açaí\n' });
    expect(native.printBuiltIn).not.toHaveBeenCalled();
  });

  it('falls back to ESC/POS with ASCII text when the service is missing', async () => {
    native.printBuiltInJob!.mockRejectedValue(unavailable);
    await print({ blocks: [{ type: 'text', text: 'Açaí' }] }, { type: 'builtin' });
    expect(native.printBuiltIn).toHaveBeenCalledTimes(1);
  });

  it('does not fall back on printer errors', async () => {
    const paper = Object.assign(new Error('paper'), { code: 'ERR_OUT_OF_PAPER' });
    native.printBuiltInJob!.mockRejectedValue(paper);
    await expect(print({ blocks: [] }, { type: 'builtin' })).rejects.toBe(paper);
    expect(native.printBuiltIn).not.toHaveBeenCalled();
  });

  it('sends raw bytes through the service too', async () => {
    native.printBuiltInJob!.mockResolvedValue(undefined);
    await printRaw(Uint8Array.from([0x1b, 0x40]), { type: 'builtin' });
    expect(native.printBuiltInJob).toHaveBeenCalledWith([{ type: 'raw', data: 'G0A=' }]);
  });
});

describe('print on a Bluetooth printer', () => {
  it('sends ESC/POS', async () => {
    await print({ blocks: [] }, { type: 'bluetooth', address: 'AA:BB:CC:DD:EE:FF' });
    expect(native.printBluetooth).toHaveBeenCalledWith('AA:BB:CC:DD:EE:FF', expect.any(String));
    expect(native.printBuiltInJob).not.toHaveBeenCalled();
  });
});
