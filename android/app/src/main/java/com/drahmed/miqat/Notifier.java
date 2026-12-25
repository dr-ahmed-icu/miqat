package com.drahmed.miqat;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

public class Notifier {

    public static final String CHANNEL = "adhan_v1";

    public static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        NotificationChannel ch = nm.getNotificationChannel(CHANNEL);
        if (ch != null) return;

        ch = new NotificationChannel(CHANNEL, c.getString(R.string.channel_name),
                NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription(c.getString(R.string.channel_desc));
        ch.enableVibration(true);
        ch.setVibrationPattern(new long[]{0, 400, 250, 400});
        ch.setBypassDnd(false);

        Uri sound = soundUri(c);
        if (sound != null) {
            AudioAttributes attrs = new AudioAttributes.Builder()
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .build();
            ch.setSound(sound, attrs);
        }
        nm.createNotificationChannel(ch);
    }

    /** The bundled adhan if present, otherwise the phone's own alarm tone. */
    private static Uri soundUri(Context c) {
        try {
            int res = c.getResources().getIdentifier("adhan", "raw", c.getPackageName());
            if (res != 0) {
                return Uri.parse("android.resource://" + c.getPackageName() + "/" + res);
            }
        } catch (Exception ignored) {
        }
        return RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
    }

    public static void showAdhan(Context c, String prayer) {
        ensureChannel(c);

        Intent open = new Intent(c, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CHANNEL)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle("\u0627\u0644\u0623\u0630\u0627\u0646 \u2014 " + prayer)
                .setContentText("\u062d\u0627\u0646 \u0627\u0644\u0622\u0646 \u0648\u0642\u062a \u0635\u0644\u0627\u0629 " + prayer)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setAutoCancel(true)
                .setContentIntent(pi)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC);

        Uri sound = soundUri(c);
        if (sound != null) b.setSound(sound);

        Notification n = b.build();
        n.flags |= Notification.FLAG_INSISTENT;
        try {
            NotificationManagerCompat.from(c).notify((int) (System.currentTimeMillis() % 100000), n);
        } catch (SecurityException ignored) {
        }
    }
}
