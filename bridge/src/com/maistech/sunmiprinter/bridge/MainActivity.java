package com.maistech.sunmiprinter.bridge;

import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class MainActivity extends Activity {
    private TextView status;
    private final Handler handler = new Handler();
    private final Runnable refresh = new Runnable() {
        @Override public void run() {
            BluetoothAdapter a = BluetoothAdapter.getDefaultAdapter();
            String name = a != null ? a.getName() : "-";
            status.setText(BridgeService.status + "\n\nBluetooth name: " + name
                + "\nJobs received: " + BridgeService.jobs);
            handler.postDelayed(this, 1000);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setPadding(48, 64, 48, 48);
        status = new TextView(this);
        status.setTextSize(20);
        status.setPadding(0, 0, 0, 48);
        Button visible = button("Make visible for pairing");
        Button test = button("Print test page");
        root.addView(status);
        root.addView(visible);
        root.addView(test);
        setContentView(root);

        BridgeService.start(this);
        visible.setOnClickListener(v -> {
            Intent i = new Intent(BluetoothAdapter.ACTION_REQUEST_DISCOVERABLE);
            i.putExtra(BluetoothAdapter.EXTRA_DISCOVERABLE_DURATION, 300);
            startActivity(i);
        });
        test.setOnClickListener(v -> new Thread(() -> {
            try {
                InnerPrinter.print(testReceipt());
            } catch (Exception e) {
                runOnUiThread(() -> status.setText("Failed: " + e.getMessage()));
            }
        }).start());
    }

    private Button button(String text) {
        Button b = new Button(this);
        b.setText(text);
        b.setTextSize(20);
        return b;
    }

    @Override protected void onResume() { super.onResume(); handler.post(refresh); }
    @Override protected void onPause() { handler.removeCallbacks(refresh); super.onPause(); }

    private static byte[] testReceipt() throws Exception {
        String when = new SimpleDateFormat("dd/MM/yyyy HH:mm:ss", Locale.US).format(new Date());
        java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream();
        b.write(new byte[]{0x1B, 0x40, 0x1B, 0x61, 0x01, 0x1D, 0x21, 0x11});
        b.write("PRINTER BRIDGE\n".getBytes("US-ASCII"));
        b.write(new byte[]{0x1D, 0x21, 0x00});
        b.write(("Ready\n" + Build.MODEL + " - " + when + "\n").getBytes("US-ASCII"));
        b.write(new byte[]{0x1B, 0x64, 0x04});
        return b.toByteArray();
    }
}
