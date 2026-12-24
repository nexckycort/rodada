package cc.evuo.rodada.autoride

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.os.SystemClock
import com.google.android.gms.location.ActivityTransition
import com.google.android.gms.location.ActivityTransitionResult
import com.google.android.gms.location.DetectedActivity

class AutoRideReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val store = AutoRideStore(context)
    when (intent.action) {
      Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_MY_PACKAGE_REPLACED -> {
        store.recording = false
        if (store.enabled) AutoRideTransitions.register(context)
      }
      TRANSITION -> if (justEnteredVehicle(intent)) tripStarted(context, store)
      SIMULATE -> if (isDebuggable(context)) tripStarted(context, store)
      NOT_A_RIDE -> {
        store.quietUntil = System.currentTimeMillis() + QUIET_AFTER_DISMISS_MS
        AutoRideNotices(context).dismissAsk()
      }
      DISCARD -> {
        store.quietUntil = System.currentTimeMillis() + QUIET_AFTER_DISMISS_MS
        AutoRideModule.discard()
      }
    }
  }

  private fun tripStarted(context: Context, store: AutoRideStore) {
    val now = System.currentTimeMillis()
    if (!store.enabled || store.recording || now < store.quietUntil) return
    store.quietUntil = now + QUIET_AFTER_NOTICE_MS
    if (store.startsAlone && AutoRideService.start(context)) return
    AutoRideNotices(context).askToRecord()
  }

  private fun justEnteredVehicle(intent: Intent): Boolean {
    val events = ActivityTransitionResult.extractResult(intent)?.transitionEvents ?: return false
    val now = SystemClock.elapsedRealtimeNanos()
    return events.any {
      it.activityType == DetectedActivity.IN_VEHICLE &&
        it.transitionType == ActivityTransition.ACTIVITY_TRANSITION_ENTER &&
        now - it.elapsedRealTimeNanos < FRESH_NANOS
    }
  }

  private fun isDebuggable(context: Context) =
    context.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0

  companion object {
    const val TRANSITION = "cc.evuo.rodada.autoride.TRANSITION"
    const val SIMULATE = "cc.evuo.rodada.autoride.SIMULATE"
    const val NOT_A_RIDE = "cc.evuo.rodada.autoride.NOT_A_RIDE"
    const val DISCARD = "cc.evuo.rodada.autoride.DISCARD"
    private const val FRESH_NANOS = 5 * 60 * 1_000_000_000L
    private const val QUIET_AFTER_NOTICE_MS = 30 * 60 * 1000L
    private const val QUIET_AFTER_DISMISS_MS = 2 * 60 * 60 * 1000L
  }
}
