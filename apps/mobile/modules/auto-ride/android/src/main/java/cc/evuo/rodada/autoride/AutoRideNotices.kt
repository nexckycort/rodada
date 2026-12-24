package cc.evuo.rodada.autoride

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

internal class AutoRideNotices(private val context: Context) {
  private val store = AutoRideStore(context)
  private val manager = NotificationManagerCompat.from(context)

  @SuppressLint("MissingPermission")
  fun askToRecord() {
    if (!manager.areNotificationsEnabled()) return
    val notice = builder("askTitle", "askBody")
      .setAutoCancel(true)
      .setContentIntent(open("rodada://record?start=${store.newTicket()}"))
      .addAction(0, store.text("askDismiss"), broadcast(AutoRideReceiver.NOT_A_RIDE))
      .build()
    manager.notify(ASK_ID, notice)
  }

  fun started(): Notification = builder("startedTitle", "startedBody")
    .setOngoing(true)
    .setContentIntent(open("rodada://record"))
    .addAction(0, store.text("startedDismiss"), broadcast(AutoRideReceiver.DISCARD))
    .build()

  fun dismissAsk() = manager.cancel(ASK_ID)

  private fun builder(title: String, body: String): NotificationCompat.Builder {
    val channel = NotificationChannel(CHANNEL, store.text("channel"), NotificationManager.IMPORTANCE_HIGH)
    manager.createNotificationChannel(channel)
    return NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(icon())
      .setContentTitle(store.text(title))
      .setContentText(store.text(body))
      .setStyle(NotificationCompat.BigTextStyle().bigText(store.text(body)))
      .setPriority(NotificationCompat.PRIORITY_HIGH)
  }

  private fun open(url: String) = PendingIntent.getActivity(
    context,
    url.hashCode(),
    Intent(Intent.ACTION_VIEW, Uri.parse(url))
      .setPackage(context.packageName)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )

  private fun broadcast(action: String) = PendingIntent.getBroadcast(
    context,
    0,
    Intent(context, AutoRideReceiver::class.java).setAction(action),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )

  private fun icon(): Int =
    context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
      .takeIf { it != 0 } ?: context.applicationInfo.icon

  companion object {
    const val STARTED_ID = 7301
    private const val ASK_ID = 7302
    private const val CHANNEL = "auto-ride"
  }
}
