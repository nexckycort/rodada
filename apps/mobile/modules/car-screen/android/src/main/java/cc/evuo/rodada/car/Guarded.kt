package cc.evuo.rodada.car

import android.util.Log

internal const val TAG = "RodadaCar"

internal inline fun guarded(task: () -> Unit) {
  runCatching(task).onFailure { Log.w(TAG, "The car screen failed, the ride goes on", it) }
}
