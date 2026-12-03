package com.voltage.eduai;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
            AdhanScheduler.scheduleFromPrefs(context);
            SharedPreferences prefs = context.getSharedPreferences("voltage_settings", Context.MODE_PRIVATE);
            if (prefs.getBoolean("daily_reminder_enabled", false)) {
                ReminderScheduler.schedule(context, prefs.getInt("daily_reminder_hour", 18), prefs.getInt("daily_reminder_minute", 0));
            }
        }
    }
}
