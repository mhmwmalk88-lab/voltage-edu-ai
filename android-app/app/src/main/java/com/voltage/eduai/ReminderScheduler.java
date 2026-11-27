package com.voltage.eduai;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import java.util.Calendar;

/** Fires ReminderReceiver every 6 hours (inexact). The receiver itself decides whether to speak up. */
public final class ReminderScheduler {
    private static final int REQUEST_CODE = 8202;
    public static final long INTERVAL_MS = 6L * 60L * 60L * 1000L;
    private ReminderScheduler() {}

    public static void schedule(Context context, int hour, int minute) {
        Calendar first = Calendar.getInstance();
        first.set(Calendar.HOUR_OF_DAY, hour); first.set(Calendar.MINUTE, minute); first.set(Calendar.SECOND, 0); first.set(Calendar.MILLISECOND, 0);
        while (first.getTimeInMillis() <= System.currentTimeMillis()) first.add(Calendar.HOUR_OF_DAY, 6);
        Intent intent = new Intent(context, ReminderReceiver.class);
        intent.setAction("voltage_daily_checkin");
        PendingIntent pending = PendingIntent.getBroadcast(context, REQUEST_CODE, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager alarm = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarm != null) alarm.setInexactRepeating(AlarmManager.RTC_WAKEUP, first.getTimeInMillis(), INTERVAL_MS, pending);
    }

    public static void cancel(Context context) {
        Intent intent = new Intent(context, ReminderReceiver.class); intent.setAction("voltage_daily_checkin");
        PendingIntent pending = PendingIntent.getBroadcast(context, REQUEST_CODE, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager alarm = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarm != null) alarm.cancel(pending);
        pending.cancel();
    }
}
