# SUNMI Printer Bridge

Small Android app that runs on a SUNMI device and makes its built-in printer available to other devices as a regular Bluetooth (SPP) ESC/POS printer.

- Listens for Bluetooth connections in a foreground service and forwards every byte to the internal printer.
- Starts on boot.
- "Make visible for pairing" opens the system dialog to pair new devices; "Print test page" checks the printer.

## Build

No Gradle needed. Requires the Android SDK (build-tools 35, platform 30) and JDK 17+.

```sh
./build.sh
adb install -r build/sunmi-printer-bridge.apk
```

The script creates a local debug keystore on first run. Use your own keystore for distribution.

## Use

1. Install and open the app on the SUNMI device.
2. Pair the other device with the SUNMI device in Android Bluetooth settings.
3. Print ESC/POS to the SUNMI device over Bluetooth, for example with `print(receipt, { type: 'bluetooth', address })` from `@maistechtecnologia/expo-sunmi-printer`.

Tested on SUNMI P2-EU (Android 7.1.1).
