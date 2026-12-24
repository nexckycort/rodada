package cc.evuo.rodada.autoride

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.os.Build
import android.util.Log
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import com.facebook.react.HeadlessJsTaskService
import com.facebook.react.bridge.Arguments
import com.facebook.react.jstasks.HeadlessJsTaskConfig

class AutoRideService : HeadlessJsTaskService() {
  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val promoted = runCatching {
      ServiceCompat.startForeground(
        this,
        AutoRideNotices.STARTED_ID,
        AutoRideNotices(this).started(),
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION else 0
      )
    }.onFailure { Log.w(TAG, "The ride could not start alone", it) }.isSuccess
    if (promoted) return super.onStartCommand(intent, flags, startId)
    AutoRideNotices(this).askToRecord()
    stopSelf()
    return START_NOT_STICKY
  }

  override fun getTaskConfig(intent: Intent?) =
    HeadlessJsTaskConfig(TASK, Arguments.createMap(), 0, true)

  companion object {
    private const val TAG = "AutoRide"
    private const val TASK = "RodadaAutoRide"

    fun start(context: Context): Boolean {
      if (!canLocateInBackground(context)) return false
      return runCatching {
        ContextCompat.startForegroundService(context, Intent(context, AutoRideService::class.java))
        acquireWakeLockNow(context)
      }.onFailure { Log.w(TAG, "The system did not allow the service", it) }.isSuccess
    }

    private fun canLocateInBackground(context: Context): Boolean {
      val permission =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) Manifest.permission.ACCESS_BACKGROUND_LOCATION
        else Manifest.permission.ACCESS_FINE_LOCATION
      return ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED
    }
  }
}
