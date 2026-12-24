package cc.evuo.rodada.car

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.net.Uri
import android.os.Build
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import com.facebook.react.HeadlessJsTaskService
import com.facebook.react.bridge.Arguments
import com.facebook.react.jstasks.HeadlessJsTaskConfig

class CarRideService : HeadlessJsTaskService() {
  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val promoted = runCatching {
      ServiceCompat.startForeground(
        this,
        NOTICE_ID,
        notice(),
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION else 0
      )
    }.onFailure { Log.w(TAG, "The ride could not start from the car", it) }.isSuccess
    if (promoted) return super.onStartCommand(intent, flags, startId)
    CarBridge.toast(CarBridge.text("needsPhone"))
    stopSelf()
    return START_NOT_STICKY
  }

  override fun getTaskConfig(intent: Intent?) =
    HeadlessJsTaskConfig(TASK, Arguments.createMap(), 0, true)

  private fun notice(): Notification {
    val name = applicationInfo.loadLabel(packageManager)
    NotificationManagerCompat.from(this).createNotificationChannel(
      NotificationChannel(CHANNEL, CarBridge.text("rideChannel").ifEmpty { name }, NotificationManager.IMPORTANCE_LOW)
    )
    return NotificationCompat.Builder(this, CHANNEL)
      .setSmallIcon(noticeIcon(this))
      .setContentTitle(CarBridge.text("rideNotice").ifEmpty { name })
      .setOngoing(true)
      .setContentIntent(
        PendingIntent.getActivity(
          this,
          0,
          Intent(Intent.ACTION_VIEW, Uri.parse("rodada://record"))
            .setPackage(packageName)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
      )
      .build()
  }

  companion object {
    private const val TASK = "RodadaCarRide"
    private const val CHANNEL = "car-ride"
    private const val NOTICE_ID = 7501

    fun start(context: Context): Boolean {
      if (!canLocateInBackground(context)) return false
      return runCatching {
        ContextCompat.startForegroundService(context, Intent(context, CarRideService::class.java))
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

internal fun noticeIcon(context: Context): Int =
  context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
    .takeIf { it != 0 } ?: context.applicationInfo.icon
