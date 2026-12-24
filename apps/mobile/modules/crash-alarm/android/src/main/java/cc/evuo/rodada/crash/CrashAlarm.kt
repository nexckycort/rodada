package cc.evuo.rodada.crash

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.util.Log

internal class CrashAlarm(private val context: Context, private val texts: Map<String, String>) {
  private val handler = Handler(Looper.getMainLooper())
  private val power = context.getSystemService(PowerManager::class.java)
  private val audio = context.getSystemService(AudioManager::class.java)
  private val vibrator = context.getSystemService(Vibrator::class.java)
  private val notices = CrashNotices(context, texts)
  private val awake = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "rodada:crash-alarm")
  private val previousVolume = audio.getStreamVolume(AudioManager.STREAM_ALARM)
  private var player: MediaPlayer? = null

  fun start(countdownMs: Long, onDeadline: () -> Unit) {
    awake.acquire(countdownMs + SOUND_AFTER_MS)
    lightScreen(countdownMs)
    notices.counting(System.currentTimeMillis() + countdownMs)
    handler.postDelayed(
      {
        notices.expired()
        lightScreen(SCREEN_AFTER_MS)
        onDeadline()
      },
      countdownMs
    )
    handler.postDelayed({ silence() }, countdownMs + SOUND_AFTER_MS)
    sound()
    vibrator.vibrate(
      VibrationEffect.createWaveform(longArrayOf(0, 700, 300), 0),
      AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build()
    )
  }

  fun stop() {
    handler.removeCallbacksAndMessages(null)
    silence()
    notices.dismiss()
    if (awake.isHeld) awake.release()
  }

  private fun sound() {
    val source = RingtoneManager.getActualDefaultRingtoneUri(context, RingtoneManager.TYPE_ALARM)
      ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
      ?: return
    runCatching {
      audio.setStreamVolume(AudioManager.STREAM_ALARM, audio.getStreamMaxVolume(AudioManager.STREAM_ALARM), 0)
    }.onFailure { Log.w(TAG, "The alarm volume could not change", it) }
    player = runCatching {
      MediaPlayer().apply {
        setAudioAttributes(
          AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
        )
        setDataSource(context, source)
        isLooping = true
        prepare()
        start()
      }
    }.onFailure { Log.w(TAG, "The alarm could not sound", it) }.getOrNull()
  }

  private fun silence() {
    vibrator.cancel()
    val playing = player ?: return
    player = null
    runCatching { playing.stop() }
    playing.release()
    runCatching { audio.setStreamVolume(AudioManager.STREAM_ALARM, previousVolume, 0) }
  }

  @Suppress("DEPRECATION")
  private fun lightScreen(forMs: Long) {
    power.newWakeLock(
      PowerManager.SCREEN_BRIGHT_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP,
      "rodada:crash-screen"
    ).acquire(forMs)
  }

  companion object {
    private const val TAG = "CrashAlarm"
    private const val SOUND_AFTER_MS = 15 * 60 * 1000L
    private const val SCREEN_AFTER_MS = 60 * 1000L
  }
}
