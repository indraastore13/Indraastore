package id.my.indraastore.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.os.Build;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    // Harus sama dengan FCM_CHANNEL_ID di server (fcm-sender-indraa) dan meta-data di AndroidManifest.
    private static final String CHANNEL_ID = "indraa_orders";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        createNotificationChannel();
    }

    /** Dibuat di sini (bukan di JS) supaya sudah ada walau notifikasi masuk saat aplikasi tertutup total. */
    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "Pesanan & status", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("Pesanan masuk, perubahan status pesanan, dan pengajuan akun");
        ch.enableVibration(true);
        nm.createNotificationChannel(ch);
    }
}
