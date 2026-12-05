package com.maistech.sunmiprinter.bridge;

import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothSocket;
import java.io.IOException;
import java.io.OutputStream;
import java.util.UUID;

/** SUNMI built-in printer, exposed by the system as the virtual Bluetooth device "InnerPrinter". */
final class InnerPrinter {
    static final UUID SPP = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
    private static final String ADDRESS = "00:11:22:33:44:55";

    private InnerPrinter() { }

    static BluetoothSocket open() throws IOException {
        BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
        BluetoothSocket socket = adapter.getRemoteDevice(ADDRESS).createRfcommSocketToServiceRecord(SPP);
        socket.connect();
        return socket;
    }

    static void print(byte[] data) throws IOException {
        BluetoothSocket socket = open();
        try {
            OutputStream out = socket.getOutputStream();
            out.write(data);
            out.flush();
            try { Thread.sleep(500); } catch (InterruptedException ignored) { Thread.currentThread().interrupt(); }
        } finally {
            socket.close();
        }
    }
}
