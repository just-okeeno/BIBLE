package com.speakword.app

import android.app.Activity
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.widget.ArrayAdapter
import android.widget.ListView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import com.speakword.app.databinding.ActivityHomeBinding
import java.util.Calendar
import java.util.Locale

class HomeActivity : AppCompatActivity() {

    private lateinit var b: ActivityHomeBinding

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        b = ActivityHomeBinding.inflate(layoutInflater)
        setContentView(b.root)

        b.startNowBtn.setOnClickListener {
            startActivity(
                Intent(this, SessionActivity::class.java).putExtra("time", "manual")
            )
        }

        b.adminBtn.setOnClickListener { requestAdmin() }

        b.addFriendBtn.setOnClickListener {
            val name = b.friendInput.text.toString().trim()
            if (name.isNotEmpty()) {
                Prefs.addFriend(this, name)
                b.friendInput.setText("")
                renderFriends()
            }
        }

        b.friendsList.setOnItemClickListener { _, _, position, _ ->
            promptEditStreak(position)
        }
    }

    override fun onResume() {
        super.onResume()
        render()
    }

    private fun render() {
        val h = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        val part = when {
            h < 12 -> "Good morning"
            h < 18 -> "Good afternoon"
            else -> "Good evening"
        }
        b.greeting.text = "$part, ${Prefs.name(this)}. Stay faithful."
        b.streakStat.text = "${Prefs.streak(this)}\n🔥 day streak"
        b.totalStat.text = "${Prefs.total(this)}\n📖 verses"
        b.nextStat.text = "${Scheduler.nextTime(this) ?: "—"}\n⏰ next session"
        renderFriends()

        val dpm = getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
        val admin = ComponentName(this, AdminReceiver::class.java)
        b.adminBtn.text = if (dpm.isAdminActive(admin)) "🛡️ Uninstall protection is ON" else "🛡️ Enable uninstall protection"
    }

    private fun renderFriends() {
        val mine = Prefs.streak(this)
        val rows = (Prefs.friends(this) + Pair("${Prefs.name(this)} (you)", mine))
            .sortedByDescending { it.second }
        val labels = rows.mapIndexed { i, (name, streak) -> "#${i + 1}  $name   🔥 $streak" }
        b.friendsList.adapter = ArrayAdapter(
            this, android.R.layout.simple_list_item_1, labels
        )
    }

    private fun promptEditStreak(position: Int) {
        val friends = Prefs.friends(this)
        if (position >= friends.size) return
        val (name, streak) = friends[position]
        android.app.AlertDialog.Builder(this)
            .setTitle("Update $name's streak (honor system)")
            .setView(ListView(this).apply {
                adapter = ArrayAdapter(
                    this@HomeActivity,
                    android.R.layout.simple_list_item_1,
                    listOf((streak + 1).toString(), (streak - 1).toString())
                )
                setOnItemClickListener { _, _, which, _ ->
                    Prefs.saveFriends(
                        this@HomeActivity,
                        friends.toMutableList().also {
                            it[position] = Pair(name, streak + if (which == 0) 1 else -1)
                        }
                    )
                    renderFriends()
                }
            })
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun requestAdmin() {
        val dpm = getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
        val admin = ComponentName(this, AdminReceiver::class.java)
        if (dpm.isAdminActive(admin)) {
            Toast.makeText(this, "Uninstall protection is already active.", Toast.LENGTH_SHORT).show()
            return
        }
        val intent = Intent(DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN).apply {
            putExtra(DevicePolicyManager.EXTRA_DEVICE_ADMIN, admin)
            putExtra(
                DevicePolicyManager.EXTRA_ADD_EXPLANATION,
                "Activating this makes SpeakWord impossible to uninstall without first deactivating it. That is the point."
            )
        }
        startActivityForResult(intent, 20)
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == 20) {
            Toast.makeText(
                this,
                if (resultCode == Activity.RESULT_OK) "Uninstall protection enabled." else "Not enabled.",
                Toast.LENGTH_SHORT
            ).show()
            render()
        }
    }
}
