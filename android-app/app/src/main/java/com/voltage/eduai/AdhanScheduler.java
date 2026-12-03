package com.voltage.eduai;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/** Schedules one alarm per prayer time. The web app sends a JSON list: [{id, ts, title, text}]. */
public final class AdhanScheduler {
    private static final String PREFS = "voltage_settings";
    private static final String ACTION = "voltage_adhan";
    private AdhanScheduler() {}

    public static void schedule(Context ctx, String json) {
        cancelAll(ctx);
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("adhan_json", json == null ? "" : json).apply();
        scheduleFromPrefs(ctx);
    }

    public static void scheduleFromPrefs(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String json = p.getString("adhan_json", "");
        if (json == null || json.isEmpty()) return;
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        long now = System.currentTimeMillis();
        StringBuilder codes = new StringBuilder();
        try {
            JSONArray arr = new JSONArray(json);
            boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                long ts = o.getLong("ts");
                if (ts <= now) continue;
                int code = (int) (ts / 60000L);
                Intent in = new Intent(ctx, AdhanReceiver.class);
                in.setAction(ACTION);
                in.putExtra("title", o.optString("title"));
                in.putExtra("text", o.optString("text"));
                in.putExtra("id", o.optString("id"));
                PendingIntent pi = PendingIntent.getBroadcast(ctx, code, in, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                try {
                    if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, ts, pi);
                    else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, ts, pi);
                } catch (SecurityException se) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, ts, pi);
                }
                codes.append(code).append(',');
            }
        } catch (Exception ignored) { }
        p.edit().putString("adhan_codes", codes.toString()).apply();
    }

    public static void cancelAll(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String codes = p.getString("adhan_codes", "");
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null || codes == null || codes.isEmpty()) return;
        for (String c : codes.split(",")) {
            if (c.isEmpty()) continue;
            try {
                Intent in = new Intent(ctx, AdhanReceiver.class);
                in.setAction(ACTION);
                PendingIntent pi = PendingIntent.getBroadcast(ctx, Integer.parseInt(c), in, PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
                if (pi != null) { am.cancel(pi); pi.cancel(); }
            } catch (Exception ignored) { }
        }
        p.edit().putString("adhan_codes", "").apply();
    }
}
