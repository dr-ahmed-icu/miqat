package com.drahmed.miqat;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/** Schedules one exact alarm per prayer, and can restore them all after a reboot. */
public class AlarmScheduler {

    public static boolean canExact(Context c) {
        if (Build.VERSION.SDK_INT < 31) return true;
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        return am != null && am.canScheduleExactAlarms();
    }

    public static void rescheduleAll(Context c) {
        String json = ScheduleStore.load(c);
        if (json == null) return;

        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        long now = System.currentTimeMillis();
        boolean exact = canExact(c);

        try {
            JSONArray arr = new JSONArray(json);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                long at = o.getLong("at");
                if (at <= now) continue;
                String name = o.optString("name", "\u0627\u0644\u0635\u0644\u0627\u0629");
                String key = o.optString("key", "prayer");
                int id = o.optInt("id", (int) (at / 60000));

                Intent intent = new Intent(c, AlarmReceiver.class);
                intent.putExtra("name", name);
                intent.putExtra("at", at);
                intent.putExtra("id", id);
                PendingIntent pi = PendingIntent.getBroadcast(c, id, intent,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

                if (exact) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                }
            }
        } catch (Exception ignored) {
        }
    }

    public static void cancelAll(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        String json = ScheduleStore.load(c);
        if (json == null) return;
        try {
            JSONArray arr = new JSONArray(json);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                int id = o.optInt("id", (int) (o.getLong("at") / 60000));
                Intent intent = new Intent(c, AlarmReceiver.class);
                PendingIntent pi = PendingIntent.getBroadcast(c, id, intent,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                am.cancel(pi);
            }
        } catch (Exception ignored) {
        }
    }
}
