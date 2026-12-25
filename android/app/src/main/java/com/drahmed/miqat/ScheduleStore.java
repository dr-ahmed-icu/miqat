package com.drahmed.miqat;

import android.content.Context;
import android.content.SharedPreferences;

/** The last schedule the web app computed, kept so a reboot can restore it. */
public class ScheduleStore {

    private static final String PREFS = "miqat";
    private static final String KEY = "schedule";

    public static void save(Context c, String json) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        p.edit().putString(KEY, json).apply();
    }

    public static String load(Context c) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        return p.getString(KEY, null);
    }
}
