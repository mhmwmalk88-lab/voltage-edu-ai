package com.voltage.eduai;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;

/** Shows the prayer-time notification. If res/raw/adhan.* exists in the project it is used as the sound. */
public class AdhanReceiver extends BroadcastReceiver {
    private static final String CHANNEL = "voltage_adhan_v1";

    @Override public void onReceive(Context context, Intent intent) {
        String title = intent.getStringExtra("title");
        String text = intent.getStringExtra("text");
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        int raw = context.getResources().getIdentifier("adhan", "raw", context.getPackageName());
        Uri sound = raw != 0 ? Uri.parse("android.resource://" + context.getPackageName() + "/" + raw) : null;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Adhan / الأذان", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("Prayer time notifications");
            ch.enableVibration(true);
            ch.setVibrationPattern(new long[]{0, 400, 200, 400});
            if (sound != null) {
                AudioAttributes aa = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
                ch.setSound(sound, aa);
            }
            nm.createNotificationChannel(ch);
        }
        if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(context, CHANNEL) : new Notification.Builder(context);
        Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        int id = (int) (System.currentTimeMillis() & 0x7fffffff);
        if (launch != null) b.setContentIntent(PendingIntent.getActivity(context, id, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        b.setSmallIcon(R.drawable.ic_launcher_foreground).setContentTitle(title == null ? "Prayer time" : title).setContentText(text == null ? "" : text)
            .setStyle(new Notification.BigTextStyle().bigText(text == null ? "" : text)).setAutoCancel(true).setCategory(Notification.CATEGORY_REMINDER);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            b.setPriority(Notification.PRIORITY_HIGH);
            if (sound != null) b.setSound(sound); else b.setDefaults(Notification.DEFAULT_SOUND);
            b.setVibrate(new long[]{0, 400, 200, 400});
        }
        nm.notify(id, b.build());
    }
}
