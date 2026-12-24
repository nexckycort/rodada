package cc.evuo.rodada.car

import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import androidx.car.app.notification.CarAppExtender
import androidx.car.app.notification.CarPendingIntent
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

internal class TurnNotice(private val context: Context) {
  private val manager = NotificationManagerCompat.from(context)
  private var alerted: CarStep? = null

  @SuppressLint("MissingPermission")
  fun show(turn: CarTurn?, onScreen: Boolean) {
    if (turn == null) return dismiss()
    if (!manager.areNotificationsEnabled()) return
    val floats = turn.close && !onScreen
    val alerts = floats && turn.step != alerted
    if (alerts) {
      alerted = turn.step
      // Android Auto never floats a notice that was already posted silently.
      manager.cancel(NOTICE_ID)
    }
    manager.createNotificationChannel(
      NotificationChannel(CHANNEL, CarBridge.text("turnChannel"), NotificationManager.IMPORTANCE_LOW)
    )
    manager.notify(
      NOTICE_ID,
      NotificationCompat.Builder(context, CHANNEL)
        .setSmallIcon(turnDrawable(turn.step.kind))
        .setContentTitle(turn.notice)
        .setContentText(turn.step.road)
        .setCategory(NotificationCompat.CATEGORY_NAVIGATION)
        .setOngoing(true)
        .setOnlyAlertOnce(!alerts)
        .extend(
          CarAppExtender.Builder()
            .setContentIntent(openInCar())
            .setImportance(
              if (floats) NotificationManagerCompat.IMPORTANCE_HIGH else NotificationManagerCompat.IMPORTANCE_LOW
            )
            .build()
        )
        .build()
    )
  }

  fun dismiss() {
    alerted = null
    manager.cancel(NOTICE_ID)
  }

  private fun openInCar() = CarPendingIntent.getCarApp(
    context,
    0,
    Intent(Intent.ACTION_VIEW).setComponent(ComponentName(context, RodadaCarService::class.java)),
    PendingIntent.FLAG_UPDATE_CURRENT
  )

  companion object {
    private const val NOTICE_ID = 7502
    private const val CHANNEL = "car-turns"
  }
}
