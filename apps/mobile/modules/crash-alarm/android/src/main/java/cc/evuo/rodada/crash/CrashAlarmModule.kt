package cc.evuo.rodada.crash

import android.content.Context
import android.util.Log
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.lang.ref.WeakReference

class CrashAlarmModule : Module() {
  private val context: Context
    get() = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()

  private var watch: ImpactWatch? = null
  private var alarm: CrashAlarm? = null

  override fun definition() = ModuleDefinition {
    Name("RodadaCrashAlarm")

    Events(IMPACT_EVENT, DEADLINE_EVENT, FINE_EVENT)

    OnCreate { current = WeakReference(this@CrashAlarmModule) }

    OnDestroy {
      watch?.stop()
      alarm?.stop()
    }

    Function("isAvailable") { ImpactWatch.isAvailable(context) }

    Function("watch") { triggerG: Double ->
      if (watch != null) return@Function true
      val next = ImpactWatch(context, triggerG) { window ->
        runCatching { sendEvent(IMPACT_EVENT, mapOf("window" to window)) }
          .onFailure { Log.w(TAG, "The impact did not reach the app", it) }
      }
      val started = next.start()
      if (started) watch = next
      return@Function started
    }

    Function("unwatch") {
      watch?.stop()
      watch = null
    }

    Function("sound") { countdownMs: Double, texts: Map<String, String> ->
      alarm?.stop()
      alarm = CrashAlarm(context, texts).also { started ->
        started.start(countdownMs.toLong()) { sendEvent(DEADLINE_EVENT) }
      }
    }

    Function("silence") { silence() }
  }

  private fun silence() {
    alarm?.stop()
    alarm = null
  }

  companion object {
    private const val TAG = "CrashAlarm"
    private const val IMPACT_EVENT = "onImpact"
    private const val DEADLINE_EVENT = "onDeadline"
    private const val FINE_EVENT = "onFine"
    private var current = WeakReference<CrashAlarmModule>(null)

    fun dismissFromNotice() {
      val module = current.get() ?: return
      module.silence()
      module.sendEvent(FINE_EVENT)
    }
  }
}
