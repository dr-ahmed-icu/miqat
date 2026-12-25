package com.drahmed.miqat;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Fires at the prayer time, with the app closed, and posts the adhan notification. */
public class AlarmReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        String name = intent.getStringExtra("name");
        if (name == null) name = "\u0627\u0644\u0635\u0644\u0627\u0629";
        Notifier.showAdhan(context, name);
        // keep the chain going: schedule whatever is still ahead
        AlarmScheduler.rescheduleAll(context);
    }
}
