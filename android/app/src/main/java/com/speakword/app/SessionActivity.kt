package com.speakword.app

import android.Manifest
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.CountDownTimer
import android.os.Handler
import android.os.Looper
import android.content.Intent
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.view.KeyEvent
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import com.speakword.app.databinding.ActivitySessionBinding
import java.io.File
import java.util.Locale
import kotlin.math.floor
import kotlin.random.Random

class SessionActivity : AppCompatActivity() {

    private lateinit var b: ActivitySessionBinding
    private lateinit var verse: Verse

    private var photoTaken = false
    private var readDone = false
    private var quizDone = false
    private var spokenIdx = 0
    private var words: List<String> = emptyList()
    private var speech: SpeechRecognizer? = null
    private var listening = false
    private var photoUri: Uri? = null
    private var scheduledTime: String? = null
    private val handler = Handler(Looper.getMainLooper())

    private val permissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { granted ->
            if (granted[Manifest.permission.CAMERA] != true) {
                Toast.makeText(this, "Camera denied — tick 'no Bible' to read on screen.", Toast.LENGTH_LONG).show()
            }
            if (granted[Manifest.permission.RECORD_AUDIO] != true) {
                b.honorBtn.visibility = android.view.View.VISIBLE
            }
        }

    private val takePicture =
        registerForActivityResult(ActivityResultContracts.TakePicture()) { ok ->
            if (ok) {
                photoTaken = true
                goReadPhase()
            }
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        b = ActivitySessionBinding.inflate(layoutInflater)
        setContentView(b.root)

        window.attributes?.let {
            it.screenBrightness = 1.0f
            window.attributes = it
        }
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        }
        try {
            startLockTask()
        } catch (_: Exception) {
        }

        scheduledTime = intent.getStringExtra("time")
        verse = Verses.all[Random.nextInt(Verses.all.size)]
        words = verse.text.split(Regex("\\s+"))

        b.verseRef.text = verse.ref.uppercase(Locale.US)
        b.verseBody.text = "“${verse.text}”"

        permissionLauncher.launch(arrayOf(Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO))

        b.photoBtn.setOnClickListener { openCamera() }
        b.noBibleCheck.setOnCheckedChangeListener { _, checked -> b.readOnScreenBtn.isEnabled = checked }
        b.readOnScreenBtn.setOnClickListener {
            photoTaken = false
            goReadPhase()
        }
        b.micBtn.setOnClickListener {
            if (listening) stopListening() else startListening()
        }
        b.honorBtn.setOnClickListener { startHonorTimer() }
        b.doneBtn.setOnClickListener {
            startActivity(Intent(this, HomeActivity::class.java))
            finishAffinity()
        }

        showCapturePhase()
    }

    private fun showCapturePhase() {
        b.phaseTitle.text = "Open your physical Bible"
        b.phaseInfo.text = "Look up this verse, hold your Bible open to it, and take a photo as proof:"
        b.photoBtn.visibility = android.view.View.VISIBLE
        b.noBibleCheck.visibility = android.view.View.VISIBLE
        b.readOnScreenBtn.visibility = android.view.View.VISIBLE
        b.micBtn.visibility = android.view.View.GONE
        b.honorBtn.visibility = android.view.View.GONE
        b.quizQuestion.visibility = android.view.View.GONE
        b.quizGroup.visibility = android.view.View.GONE
        b.quizStatus.visibility = android.view.View.GONE
        b.doneText.visibility = android.view.View.GONE
        b.doneBtn.visibility = android.view.View.GONE
    }

    private fun openCamera() {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            Toast.makeText(this, "Camera permission is required to prove you opened your Bible.", Toast.LENGTH_LONG).show()
            return
        }
        val dir = File(cacheDir, "images").apply { mkdirs() }
        val file = File(dir, "bible_${System.currentTimeMillis()}.jpg")
        val uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", file)
        photoUri = uri
        try {
            takePicture.launch(uri)
        } catch (e: Exception) {
            Toast.makeText(this, "No camera available: ${e.message}", Toast.LENGTH_LONG).show()
        }
    }

    private fun goReadPhase() {
        b.phaseTitle.text = if (photoTaken) "Now say it out loud too" else "Read the verse on screen — out loud"
        b.phaseInfo.text = if (photoTaken)
            "Photo received. Now read the verse aloud — the app is listening."
        else
            "Read the verse aloud. The app is listening."
        b.photoBtn.visibility = android.view.View.GONE
        b.noBibleCheck.visibility = android.view.View.GONE
        b.readOnScreenBtn.visibility = android.view.View.GONE
        b.micBtn.visibility = android.view.View.VISIBLE
        b.micBtn.text = "🎙️ Start reading aloud"
        b.progressText.text = "0 / ${words.size} words"

        if (SpeechRecognizer.isRecognitionAvailable(this)) {
            speech = SpeechRecognizer.createSpeechRecognizer(this).apply {
                setRecognitionListener(listener)
            }
        } else {
            b.honorBtn.visibility = android.view.View.VISIBLE
            Toast.makeText(this, "Speech recognition unavailable — use the timer.", Toast.LENGTH_LONG).show()
        }
    }

    private val listener = object : RecognitionListener {
        override fun onResults(results: Bundle) {
            val text = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull() ?: ""
            feed(text)
            scheduleRestart()
        }

        override fun onPartialResults(partialResults: Bundle) {
            val text = partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull() ?: ""
            feed(text)
        }

        override fun onError(error: Int) {
            if (!readDone) {
                if (error == SpeechRecognizer.ERROR_NO_MATCH) {
                    b.micBtn.text = "🔴 Listening… speak louder"
                } else {
                    scheduleRestart()
                }
            }
        }

        override fun onEndOfSpeech() {}
        override fun onReadyForSpeech(params: Bundle?) {}
        override fun onBeginningOfSpeech() {}
        override fun onRmsChanged(rmsdB: Float) {}
        override fun onBufferReceived(buffer: ByteArray?) {}
        override fun onEvent(eventType: Int, params: Bundle?) {}

        private fun scheduleRestart() {
            if (!readDone && listening) {
                handler.postDelayed({ if (listening && !readDone) startRecognition() }, 300)
            }
        }
    }

    private fun startListening() {
        if (speech == null) {
            Toast.makeText(this, "Speech recognition unavailable — use the timer.", Toast.LENGTH_LONG).show()
            return
        }
        listening = true
        b.micBtn.text = "🔴 Listening… read aloud"
        startRecognition()
    }

    private fun startRecognition() {
        if (speech == null || readDone) return
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US")
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
        }
        try {
            speech?.startListening(intent)
        } catch (_: Exception) {
        }
    }

    private fun stopListening() {
        listening = false
        handler.removeCallbacksAndMessages(null)
        try {
            speech?.stopListening()
        } catch (_: Exception) {
        }
        b.micBtn.text = "🎙️ Resume reading"
    }

    private val fillers = setOf("a", "an", "the", "and", "of", "uh", "um", "er", "ah", "so", "to", "o")

    private fun normalize(w: String): String =
        w.lowercase(Locale.US).replace(Regex("[^a-z']"), "").replace("'", "")

    private fun matches(spoken: String, expected: String): Boolean {
        val s = normalize(spoken)
        val e = normalize(expected)
        if (s.isEmpty() || e.isEmpty()) return false
        if (s == e) return true
        if (s.startsWith(e) || e.startsWith(s)) return minOf(s.length, e.length) >= 3
        if (e.length > 3 && s.length > 3) {
            val len = maxOf(s.length, e.length)
            var diff = 0
            for (i in 0 until len) if (s.getOrNull(i) != e.getOrNull(i)) diff++
            return diff <= floor(e.length / 4.0).toInt()
        }
        return false
    }

    private fun feed(transcript: String) {
        if (readDone) return
        for (w in transcript.split(Regex("\\s+"))) {
            if (spokenIdx >= words.size) break
            if (normalize(w) in fillers) continue
            if (matches(w, words[spokenIdx])) {
                spokenIdx++
                continue
            }
            for (look in 1..3) {
                if (spokenIdx + look < words.size && matches(w, words[spokenIdx + look])) {
                    spokenIdx += look + 1
                    break
                }
            }
        }
        b.progressText.text = "$spokenIdx / ${words.size} words"
        if (spokenIdx.toDouble() / words.size >= 0.8) completeRead()
    }

    private fun startHonorTimer() {
        b.honorBtn.isEnabled = false
        object : CountDownTimer(10000, 1000) {
            override fun onTick(ms: Long) {
                b.honorBtn.text = "⏳ Read aloud now… ${ms / 1000 + 1}s"
            }

            override fun onFinish() {
                b.honorBtn.isEnabled = true
                b.honorBtn.text = "⏱️ Start 10s read-aloud timer"
                spokenIdx = words.size
                b.progressText.text = "${words.size} / ${words.size} words"
                completeRead()
            }
        }.start()
    }

    private fun completeRead() {
        if (readDone) return
        readDone = true
        listening = false
        handler.removeCallbacksAndMessages(null)
        try {
            speech?.destroy()
        } catch (_: Exception) {
        }
        speech = null
        b.micBtn.visibility = android.view.View.GONE
        b.honorBtn.visibility = android.view.View.GONE
        b.progressText.text = "✅ Verse read aloud"
        handler.postDelayed({ loadQuiz() }, 800)
    }

    private fun loadQuiz() {
        b.phaseTitle.text = "Prove you read it"
        b.phaseInfo.text = "One question about the verse:"
        b.quizQuestion.visibility = android.view.View.VISIBLE
        b.quizGroup.visibility = android.view.View.VISIBLE
        b.quizStatus.visibility = android.view.View.VISIBLE
        b.quizQuestion.text = verse.question
        b.quizGroup.removeAllViews()
        verse.options.forEachIndexed { i, opt ->
            val rb = android.widget.RadioButton(this)
            rb.text = opt
            rb.setTextColor(ContextCompat.getColor(this, R.color.text))
            rb.setOnClickListener {
                if (i == verse.answer) {
                    rb.setTextColor(ContextCompat.getColor(this, R.color.green))
                    b.quizStatus.text = ""
                    quizDone = true
                    handler.postDelayed({ finishSession() }, 600)
                } else {
                    rb.setTextColor(ContextCompat.getColor(this, R.color.red))
                    rb.isEnabled = false
                    b.quizStatus.text = "Wrong — re-read the verse and try again."
                }
            }
            b.quizGroup.addView(rb)
        }
    }

    private fun finishSession() {
        if (!quizDone) return
        Prefs.recordCompletion(this, if (scheduledTime == "manual") null else scheduledTime)
        Scheduler.rescheduleAll(this)
        b.phaseTitle.text = "Done"
        b.phaseInfo.text = ""
        b.quizQuestion.visibility = android.view.View.GONE
        b.quizGroup.visibility = android.view.View.GONE
        b.quizStatus.visibility = android.view.View.GONE
        b.doneText.text = "🔥 Session complete — streak ${Prefs.streak(this)} day(s)"
        b.doneText.visibility = android.view.View.VISIBLE
        b.doneBtn.visibility = android.view.View.VISIBLE
        try {
            stopLockTask()
        } catch (_: Exception) {
        }
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (keyCode == KeyEvent.KEYCODE_BACK || keyCode == KeyEvent.KEYCODE_HOME) {
            Toast.makeText(this, "Finish your session. The verse is waiting.", Toast.LENGTH_SHORT).show()
            return true
        }
        return super.onKeyDown(keyCode, event)
    }

    override fun onBackPressed() {
        Toast.makeText(this, "Finish your session. The verse is waiting.", Toast.LENGTH_SHORT).show()
    }

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        try {
            speech?.destroy()
        } catch (_: Exception) {
        }
        try {
            stopLockTask()
        } catch (_: Exception) {
        }
        super.onDestroy()
    }
}
