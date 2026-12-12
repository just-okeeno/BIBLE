package com.speakword.app

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

object Prefs {
    private const val FILE = "speakword"

    private fun prefs(ctx: Context): SharedPreferences =
        ctx.getSharedPreferences(FILE, Context.MODE_PRIVATE)

    fun isSetup(ctx: Context): Boolean = prefs(ctx).getBoolean("accepted", false)

    fun name(ctx: Context): String = prefs(ctx).getString("name", "") ?: ""

    fun setSetup(
        ctx: Context,
        name: String,
        consistent: String,
        closer: String,
        hour: Int,
        minute: Int,
        night: Boolean
    ) {
        prefs(ctx).edit()
            .putBoolean("accepted", true)
            .putString("name", name)
            .putString("consistent", consistent)
            .putString("closer", closer)
            .putInt("hour", hour)
            .putInt("minute", minute)
            .putBoolean("night", night)
            .apply()
    }

    fun hour(ctx: Context): Int = prefs(ctx).getInt("hour", 20)
    fun minute(ctx: Context): Int = prefs(ctx).getInt("minute", 0)
    fun night(ctx: Context): Boolean = prefs(ctx).getBoolean("night", false)

    fun times(ctx: Context): List<String> {
        val list = mutableListOf(
            String.format(Locale.US, "%02d:%02d", hour(ctx), minute(ctx))
        )
        if (night(ctx)) list.add(Scheduler.NIGHT_SESSION)
        return list
    }

    fun total(ctx: Context): Int = prefs(ctx).getInt("total", 0)
    fun streak(ctx: Context): Int = prefs(ctx).getInt("streak", 0)

    private fun today(): String =
        SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

    private fun yesterday(): String =
        SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date(System.currentTimeMillis() - 86400000L))

    fun doneTimesToday(ctx: Context): Set<String> =
        prefs(ctx).getStringSet("done_" + today(), emptySet()) ?: emptySet()

    fun recordCompletion(ctx: Context, time: String?) {
        val p = prefs(ctx)
        val edit = p.edit()
        if (time != null) {
            val key = "done_" + today()
            val done = p.getStringSet(key, emptySet())?.toMutableSet() ?: mutableSetOf()
            done.add(time)
            edit.putStringSet(key, done)
        }
        val total = p.getInt("total", 0) + 1
        edit.putInt("total", total)
        if (p.getString("lastRead", "") != today()) {
            val streak = if (p.getString("lastRead", "") == yesterday()) p.getInt("streak", 0) + 1 else 1
            edit.putInt("streak", streak)
            edit.putString("lastRead", today())
        }
        edit.apply()
    }

    fun friends(ctx: Context): MutableList<Pair<String, Int>> {
        val out = mutableListOf<Pair<String, Int>>()
        try {
            val arr = JSONArray(prefs(ctx).getString("friends", "[]") ?: "[]")
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                out.add(Pair(o.getString("name"), o.getInt("streak")))
            }
        } catch (_: Exception) {
        }
        return out
    }

    fun addFriend(ctx: Context, name: String) {
        val list = friends(ctx)
        if (list.any { it.first.equals(name, ignoreCase = true) }) return
        list.add(Pair(name, 0))
        saveFriends(ctx, list)
    }

    fun saveFriends(ctx: Context, list: List<Pair<String, Int>>) {
        val arr = JSONArray()
        list.forEach { (name, streak) ->
            arr.put(JSONObject().put("name", name).put("streak", streak))
        }
        prefs(ctx).edit().putString("friends", arr.toString()).apply()
    }
}
