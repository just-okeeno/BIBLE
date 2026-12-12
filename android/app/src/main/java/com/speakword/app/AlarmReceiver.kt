package com.speakword.app

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat

class AlarmReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val time = intent.getStringExtra("time")
        Scheduler.rescheduleAll(context)

        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL_ID, "Forced sessions", NotificationManager.IMPORTANCE_HIGH)
        )

        val fullScreen = Intent(context, SessionActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
            putExtra("time", time)
        }
        val pi = PendingIntent.getActivity(
            context, 100, fullScreen,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_app)
            .setContentTitle("SpeakWord — time to read")
            .setContentText("Your Bible session is starting. No escape until it's done.")
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setFullScreenIntent(pi, true)
            .setAutoCancel(true)
            .build()

        try {
            nm.notify(200, notification)
        } catch (_: SecurityException) {
        }

        try {
            context.startActivity(fullScreen)
        } catch (_: Exception) {
        }
    }

    companion object {
        const val CHANNEL_ID = "sessions"
    }
}
