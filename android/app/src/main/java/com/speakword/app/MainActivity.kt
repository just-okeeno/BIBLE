package com.speakword.app

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.speakword.app.databinding.ActivityMainBinding

class MainActivity : AppCompatActivity() {

    private lateinit var b: ActivityMainBinding

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        b = ActivityMainBinding.inflate(layoutInflater)
        setContentView(b.root)
        b.timePicker.setIs24HourView(true)
        b.timePicker.hour = 20
        b.timePicker.minute = 0

        b.finishBtn.setOnClickListener {
            val name = b.nameInput.text.toString().trim()
            val q1 = when {
                b.q1a.isChecked -> "regularly"
                b.q1b.isChecked -> "sometimes"
                b.q1c.isChecked -> "no"
                else -> null
            }
            val q2 = when {
                b.q2a.isChecked -> "yes"
                b.q2b.isChecked -> "notsure"
                b.q2c.isChecked -> "no"
                else -> null
            }
            if (name.isEmpty()) {
                Toast.makeText(this, "Enter your name first.", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            if (q1 == null || q2 == null) {
                Toast.makeText(this, "Answer both questions honestly.", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            if (!b.acceptCheck.isChecked) {
                Toast.makeText(this, "You must accept the warning to continue.", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            Prefs.setSetup(this, name, q1, q2, b.timePicker.hour, b.timePicker.minute, b.nightCheck.isChecked)
            requestNotificationPermission()
            Scheduler.rescheduleAll(this)
            startActivity(Intent(this, HomeActivity::class.java))
            finish()
        }
    }

    private fun requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            ActivityCompat.requestPermissions(
                this, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 10
            )
        }
    }
}
