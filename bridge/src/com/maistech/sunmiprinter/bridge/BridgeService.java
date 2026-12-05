package com.maistech.sunmiprinter.bridge;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothServerSocket;
import android.bluetooth.BluetoothSocket;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.util.Log;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * Makes a SUNMI device show up as a Bluetooth (SPP) printer to other devices.
 * Every incoming connection is forwarded, byte by byte, to the built-in printer.
 */
public class BridgeService extends Service {
    static final String TAG = "SunmiPrinterBridge";
    static final String SERVICE_NAME = "SUNMI Printer Bridge";
    private static final String CHANNEL = "bridge";
    private static final int IDLE_TIMEOUT_MS = 3000;

    static volatile String status = "Stopped";
    static volatile int jobs = 0;

    private volatile boolean running;
    private BluetoothServerSocket server;
    private Thread acceptThread;
    private PowerManager.WakeLock wakeLock;

    static void start(Context context) {
        Intent intent = new Intent(context, BridgeService.class);
        if (Build.VERSION.SDK_INT >= 26) context.startForegroundService(intent); else context.startService(intent);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        startForeground(1, notification());
        if (!running) {
            running = true;
            PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, TAG);
            wakeLock.acquire();
            acceptThread = new Thread(this::acceptLoop, "bridge-accept");
            acceptThread.start();
        }
        return START_STICKY;
    }

    private void acceptLoop() {
        while (running) {
            BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
            if (adapter == null || !adapter.isEnabled()) {
                status = "Bluetooth is off";
                sleep(2000);
                continue;
            }
            try {
                server = adapter.listenUsingRfcommWithServiceRecord(SERVICE_NAME, InnerPrinter.SPP);
                status = "Ready. Waiting for a connection";
                while (running) {
                    BluetoothSocket client = server.accept();
                    handle(client);
                }
            } catch (IOException e) {
                if (running) {
                    Log.w(TAG, "Bluetooth server failed, reopening", e);
                    status = "Reopening Bluetooth...";
                    sleep(1000);
                }
            } finally {
                closeQuietly(server);
            }
        }
    }

    /** Forwards whatever the remote device sends. The session ends when it disconnects. */
    private void handle(BluetoothSocket client) {
        String who = client.getRemoteDevice().getName();
        if (who == null) who = client.getRemoteDevice().getAddress();
        status = "Receiving from " + who;
        BluetoothSocket printer = null;
        long total = 0;
        try {
            InputStream in = client.getInputStream();
            byte[] buffer = new byte[4096];
            int n;
            while ((n = in.read(buffer)) != -1) {
                if (printer == null) printer = InnerPrinter.open();
                OutputStream out = printer.getOutputStream();
                out.write(buffer, 0, n);
                out.flush();
                total += n;
            }
        } catch (IOException e) {
            // A remote disconnect also lands here; it is not an error once data arrived.
            if (total == 0) Log.w(TAG, "session failed with " + who, e);
        } finally {
            if (printer != null) {
                sleep(500);
                closeQuietly(printer);
            }
            closeQuietly(client);
        }
        if (total > 0) jobs++;
        Log.i(TAG, "session with " + who + " ended: " + total + " bytes");
        status = total > 0 ? "Ready. Last job: " + total + " bytes from " + who : "Ready. Waiting for a connection";
    }

    @Override
    public void onDestroy() {
        running = false;
        closeQuietly(server);
        if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
        status = "Stopped";
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }

    private Notification notification() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel(CHANNEL, "Printer bridge", NotificationManager.IMPORTANCE_LOW));
            b = new Notification.Builder(this, CHANNEL);
        } else {
            b = new Notification.Builder(this);
        }
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), 0);
        return b.setContentTitle("SUNMI Printer Bridge")
            .setContentText("Receiving print jobs over Bluetooth")
            .setSmallIcon(android.R.drawable.stat_sys_data_bluetooth)
            .setContentIntent(open)
            .setOngoing(true)
            .build();
    }

    private static void sleep(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException ignored) { Thread.currentThread().interrupt(); }
    }

    private static void closeQuietly(java.io.Closeable c) {
        try { if (c != null) c.close(); } catch (IOException ignored) { }
    }
}
