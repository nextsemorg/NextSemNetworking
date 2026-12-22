package online.nextsem.networkingtv

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.KeyEvent
import android.view.View
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import org.videolan.libvlc.LibVLC
import org.videolan.libvlc.Media
import org.videolan.libvlc.MediaPlayer
import org.videolan.libvlc.util.VLCVideoLayout
import java.util.Locale

class PlayerActivity : AppCompatActivity() {

    private lateinit var vlcLayout: VLCVideoLayout
    private lateinit var osdOverlay: LinearLayout
    private lateinit var titleView: TextView
    private lateinit var subtitleView: TextView
    private lateinit var statusView: TextView
    private lateinit var timeView: TextView
    private lateinit var progressBar: ProgressBar

    private var libVLC: LibVLC? = null
    private var mediaPlayer: MediaPlayer? = null

    private var uid: String = ""
    private var startMs: Long = 0L
    private var lastKnownPos: Long = 0L
    private var lastKnownDur: Long = 0L
    private var didSeekInitial = false

    private val handler = Handler(Looper.getMainLooper())
    private val hideOsdRunnable = Runnable { osdOverlay.visibility = View.GONE }

    private val updateProgressRunnable = object : Runnable {
        override fun run() {
            val mp = mediaPlayer
            if (mp != null) {
                val pos = mp.time
                val dur = mp.length
                if (pos >= 0) lastKnownPos = pos
                if (dur > 0) {
                    lastKnownDur = dur
                    val ratio = ((pos.toDouble() / dur.toDouble()) * 1000.0).toInt().coerceIn(0, 1000)
                    progressBar.progress = ratio
                    timeView.text = "${formatMs(pos)} / ${formatMs(dur)}"
                }
                statusView.text = if (mp.isPlaying) "▶ PLAYING" else "⏸ PAUSED"
            }
            handler.postDelayed(this, 500)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_player)

        vlcLayout = findViewById(R.id.vlcVideoLayout)
        osdOverlay = findViewById(R.id.osdOverlay)
        titleView = findViewById(R.id.playerTitle)
        subtitleView = findViewById(R.id.playerSubtitle)
        statusView = findViewById(R.id.playerStatus)
        timeView = findViewById(R.id.playerTime)
        progressBar = findViewById(R.id.playerProgress)

        uid = intent.getStringExtra("uid") ?: ""
        startMs = intent.getLongExtra("startMs", 0L)
        titleView.text = intent.getStringExtra("title") ?: "Cisco CCNA Lesson"
        subtitleView.text = intent.getStringExtra("subtitle") ?: "NEXTSEM NETWORKING TV"
        val videoUrl = intent.getStringExtra("url") ?: ""

        val options = arrayListOf(
            "--network-caching=1500",
            "--http-reconnect"
        )
        libVLC = LibVLC(this, options)
        mediaPlayer = MediaPlayer(libVLC).apply {
            attachViews(vlcLayout, null, false, false)
            setEventListener { event ->
                when (event.type) {
                    MediaPlayer.Event.Playing -> {
                        if (!didSeekInitial && startMs > 3000) {
                            didSeekInitial = true
                            time = startMs
                        }
                    }
                    MediaPlayer.Event.EndReached -> {
                        lastKnownPos = lastKnownDur
                        finishWithResult()
                    }
                }
            }
        }

        val media = Media(libVLC, Uri.parse(videoUrl)).apply {
            setHWDecoderEnabled(true, false)
        }
        mediaPlayer?.media = media
        media.release()
        mediaPlayer?.play()

        showOsdBriefly()
        handler.post(updateProgressRunnable)
    }

    private fun showOsdBriefly() {
        osdOverlay.visibility = View.VISIBLE
        handler.removeCallbacks(hideOsdRunnable)
        handler.postDelayed(hideOsdRunnable, 4000)
    }

    private fun formatMs(ms: Long): String {
        val totalSec = (ms / 1000).coerceAtLeast(0)
        val mins = totalSec / 60
        val secs = totalSec % 60
        return String.format(Locale.US, "%02d:%02d", mins, secs)
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        val mp = mediaPlayer ?: return super.onKeyDown(keyCode, event)
        when (keyCode) {
            KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> {
                if (mp.isPlaying) mp.pause() else mp.play()
                showOsdBriefly()
                return true
            }
            KeyEvent.KEYCODE_DPAD_RIGHT, KeyEvent.KEYCODE_MEDIA_FAST_FORWARD -> {
                val target = (mp.time + 10_000L).coerceAtMost((mp.length - 1000L).coerceAtLeast(0L))
                mp.time = target
                showOsdBriefly()
                return true
            }
            KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_MEDIA_REWIND -> {
                val target = (mp.time - 10_000L).coerceAtLeast(0L)
                mp.time = target
                showOsdBriefly()
                return true
            }
            KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_DPAD_DOWN -> {
                showOsdBriefly()
                return true
            }
            KeyEvent.KEYCODE_BACK -> {
                finishWithResult()
                return true
            }
        }
        return super.onKeyDown(keyCode, event)
    }

    private fun finishWithResult() {
        val mp = mediaPlayer
        if (mp != null) {
            if (mp.time >= 0) lastKnownPos = mp.time
            if (mp.length > 0) lastKnownDur = mp.length
        }
        val data = Intent().apply {
            putExtra("uid", uid)
            putExtra("positionMs", lastKnownPos)
            putExtra("durationMs", lastKnownDur)
        }
        setResult(Activity.RESULT_OK, data)
        finish()
    }

    override fun onDestroy() {
        super.onDestroy()
        handler.removeCallbacksAndMessages(null)
        mediaPlayer?.stop()
        mediaPlayer?.detachViews()
        mediaPlayer?.release()
        libVLC?.release()
    }
}
