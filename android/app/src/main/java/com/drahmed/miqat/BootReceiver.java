package com.drahmed.miqat;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Android forgets alarms on reboot: put them back. */
public class BootReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        Notifier.ensureChannel(context);
        AlarmScheduler.rescheduleAll(context);
    }
}
