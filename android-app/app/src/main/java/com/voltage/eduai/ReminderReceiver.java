package com.voltage.eduai;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/**
 * Runs from the repeating alarm (every ~6 hours) and for one-off reminders.
 *  - motivational "you missed class" messages (max 2 a day, never at night, never after attending)
 *  - background update check: tells the student when a new version is out
 *  - tells the student when the problem they hit was fixed in a newer version
 */
public class ReminderReceiver extends BroadcastReceiver {
    static final String DEFAULT_MANIFEST = "https://github.com/mhmwmalk88-lab/voltage-edu-ai/releases/latest/download/update.json";
    private static final String[] MOTIVATION = {
        "إنت لسه محضرتش الحصة النهارده 😅 المستر مستنيك!",
        "المستر عايز منك مجهود أكبر النهارده 💪 حصة صغيرة وتبقى بطل.",
        "نص ساعة مذاكرة النهارده بتفرق كتير ⭐ يلا نبدأ؟",
        "المستر زعلان شوية إنك مجيتش النهارده 🥺 تعالى نصالحه بحصة.",
        "فاضل خطوة صغيرة: افتح التطبيق وابدأ درس 🚀",
        "الشاطر مش اللي ما بيغلطش، الشاطر اللي بيذاكر كل يوم 🔥 المستر مستنيك.",
        "يوم من غير مذاكرة يوم ناقص 📚 ولسه عندك وقت النهارده!"
    };

    @Override public void onReceive(Context context, Intent intent) {
        boolean daily = "voltage_daily_checkin".equals(intent.getAction());
        SharedPreferences prefs = context.getSharedPreferences("voltage_settings", Context.MODE_PRIVATE);
        if (!daily) { // one-off reminder scheduled from the app
            post(context, (int) (System.currentTimeMillis() & 0x7fffffff), intent.getStringExtra("title"), intent.getStringExtra("message"));
            return;
        }
        if (!prefs.getBoolean("daily_reminder_enabled", false)) return;
        int hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
        if (hour >= 22 || hour < 9) return; // quiet hours

        String today = new SimpleDateFormat("yyyyMMdd", Locale.US).format(new Date());
        if (!today.equals(prefs.getString("last_lesson_day", ""))) {
            int sent = today.equals(prefs.getString("motiv_day", "")) ? prefs.getInt("motiv_count", 0) : 0;
            if (sent < 2) {
                int doy = Calendar.getInstance().get(Calendar.DAY_OF_YEAR);
                post(context, 4201, "المستر مستنيك", MOTIVATION[(doy + sent) % MOTIVATION.length]);
                prefs.edit().putString("motiv_day", today).putInt("motiv_count", sent + 1).apply();
            }
        }

        final PendingResult pr = goAsync();
        new Thread(() -> {
            try { checkUpdate(context, prefs); } catch (Exception ignored) { } finally { pr.finish(); }
        }).start();
    }

    private void checkUpdate(Context context, SharedPreferences prefs) throws Exception {
        String url = prefs.getString("update_manifest_url", "");
        if (url == null || url.isEmpty()) url = DEFAULT_MANIFEST;
        if (!url.startsWith("https://")) return;
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000); c.setReadTimeout(10000); c.setInstanceFollowRedirects(true);
        if (c.getResponseCode() != 200) return;
        StringBuilder sb = new StringBuilder();
        try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"))) { String line; while ((line = r.readLine()) != null && sb.length() < 20000) sb.append(line); }
        JSONObject j = new JSONObject(sb.toString());
        int remote = j.optInt("version_code", 0);
        long installed;
        try {
            android.content.pm.PackageInfo pi = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
            installed = Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : (long) pi.versionCode;
        } catch (Exception e) { return; }
        if (remote <= installed) return;
        int incident = prefs.getInt("incident_vc", 0);
        if (incident > 0 && remote > incident) {
            if (prefs.getInt("incident_notified_vc", 0) != remote) {
                post(context, 4203, "المستر خف! 🎉", "المشكلة اللي حصلت اتصلحت. افتح التطبيق ونزّل التحديث وكمّل حصتك.");
                prefs.edit().putInt("incident_notified_vc", remote).apply();
            }
        } else if (prefs.getInt("update_notified_vc", 0) != remote) {
            post(context, 4202, "تحديث جديد 🎁", "فيه نسخة جديدة من VOLTAGE EDU AI. افتح التطبيق وحدّث.");
            prefs.edit().putInt("update_notified_vc", remote).apply();
        }
    }

    private void post(Context context, int id, String title, String message) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel("voltage_updates", "VOLTAGE EDU AI", NotificationManager.IMPORTANCE_DEFAULT);
            channel.setDescription("تذكيرات وتحديثات تعليمية اختيارية");
            NotificationManager nm = context.getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(channel);
        }
        if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(context, "voltage_updates") : new Notification.Builder(context);
        Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (launch != null) {
            builder.setContentIntent(PendingIntent.getActivity(context, id, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }
        builder.setSmallIcon(R.drawable.ic_launcher_foreground).setContentTitle(title == null ? "تذكير من VOLTAGE" : title)
            .setContentText(message == null ? "موعد الحصة قرب" : message).setStyle(new Notification.BigTextStyle().bigText(message == null ? "" : message)).setAutoCancel(true);
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager != null) manager.notify(id, builder.build());
    }
}
