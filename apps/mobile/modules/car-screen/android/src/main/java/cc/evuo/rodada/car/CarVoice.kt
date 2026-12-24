package cc.evuo.rodada.car

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale
import java.util.concurrent.atomic.AtomicInteger

internal class CarVoice(private val context: Context) {
  private val audio = context.getSystemService(AudioManager::class.java)
  private val sound = AudioAttributes.Builder()
    .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
    .build()
  private val focus = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
    .setAudioAttributes(sound)
    .build()
  private val latest = AtomicInteger()
  private var speech: TextToSpeech? = null

  @Volatile
  private var ready = false

  fun prepare(language: String) {
    if (speech != null) return
    speech = TextToSpeech(context) { status ->
      val engine = speech
      if (status != TextToSpeech.SUCCESS || engine == null) return@TextToSpeech
      engine.setAudioAttributes(sound)
      engine.setOnUtteranceProgressListener(releaseWhenDone)
      ready = engine.setLanguage(Locale.forLanguageTag(language)) >= TextToSpeech.LANG_AVAILABLE
    }
  }

  fun say(text: String): Boolean {
    val engine = speech
    if (!ready || engine == null) return false
    if (audio.requestAudioFocus(focus) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) return true
    return engine.speak(text, TextToSpeech.QUEUE_ADD, null, latest.incrementAndGet().toString()) ==
      TextToSpeech.SUCCESS
  }

  fun hush() {
    speech?.stop()
    audio.abandonAudioFocusRequest(focus)
  }

  private val releaseWhenDone = object : UtteranceProgressListener() {
    override fun onStart(id: String?) = Unit

    override fun onDone(id: String?) = release(id)

    @Deprecated("Deprecated in Java")
    override fun onError(id: String?) = release(id)

    private fun release(id: String?) {
      if (id == latest.get().toString()) audio.abandonAudioFocusRequest(focus)
    }
  }
}
