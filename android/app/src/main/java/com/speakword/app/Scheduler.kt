package com.speakword.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import java.time.LocalTime
import java.util.Calendar
import java.util.Locale

object Scheduler {

    const val NIGHT_SESSION = "21:30"

    fun rescheduleAll(context: Context) {
        if (!Prefs.isSetup(context)) return
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        Prefs.times(context).forEachIndexed { i, time -> schedule(context, am, time, i + 1) }
    }

    private fun parse(time: String): Pair<Int, Int> {
        val parts = time.split(":")
        return Pair(parts[0].toInt(), parts[1].toInt())
    }

    private fun schedule(context: Context, am: AlarmManager, time: String, code: Int) {
        val (h, m) = parse(time)
        val cal = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, h)
            set(Calendar.MINUTE, m)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        if (cal.timeInMillis <= System.currentTimeMillis() || Prefs.doneTimesToday(context).contains(time)) {
            cal.add(Calendar.DAY_OF_YEAR, 1)
        }
        val intent = Intent(context, AlarmReceiver::class.java).apply {
            putExtra("time", time)
        }
        val pi = PendingIntent.getBroadcast(
            context, code, intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val canExact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()
        if (canExact) {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.timeInMillis, pi)
        } else {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.timeInMillis, pi)
        }
    }

    fun nextTime(context: Context): String? {
        val done = Prefs.doneTimesToday(context)
        val now = LocalTime.now()
        return Prefs.times(context)
            .filter { it !in done }
            .mapNotNull { t ->
                val (h, m) = parse(t)
                val lt = LocalTime.of(h, m)
                if (lt.isAfter(now)) t else null
            }
            .minOrNull()
    }
}
