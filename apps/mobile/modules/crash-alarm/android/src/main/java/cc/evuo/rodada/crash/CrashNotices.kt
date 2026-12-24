package cc.evuo.rodada.crash

import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

internal class CrashNotices(private val context: Context, private val texts: Map<String, String>) {
  private val manager = NotificationManagerCompat.from(context)

  fun counting(deadline: Long) = post(
    builder("countingTitle", "countingBody")
      .setWhen(deadline)
      .setShowWhen(true)
      .setUsesChronometer(true)
      .setChronometerCountDown(true)
  )

  fun expired() = post(builder("expiredTitle", "expiredBody"))

  fun dismiss() = manager.cancel(NOTICE_ID)

  @SuppressLint("MissingPermission")
  private fun post(notice: NotificationCompat.Builder) {
    if (manager.areNotificationsEnabled()) manager.notify(NOTICE_ID, notice.build())
  }

  private fun builder(title: String, body: String): NotificationCompat.Builder {
    val channel = NotificationChannel(CHANNEL, texts["channel"], NotificationManager.IMPORTANCE_HIGH).apply {
      setSound(null, null)
      enableVibration(false)
    }
    manager.createNotificationChannel(channel)
    return NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(icon())
      .setContentTitle(texts[title])
      .setContentText(texts[body])
      .setStyle(NotificationCompat.BigTextStyle().bigText(texts[body]))
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setContentIntent(openAlarm())
      .addAction(0, texts["fine"], imFine())
  }

  private fun openAlarm() = PendingIntent.getActivity(
    context,
    0,
    Intent(Intent.ACTION_VIEW, Uri.parse("rodada://crash"))
      .setPackage(context.packageName)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )

  private fun imFine() = PendingIntent.getBroadcast(
    context,
    0,
    Intent(context, CrashAlarmReceiver::class.java),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )

  private fun icon(): Int =
    context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
      .takeIf { it != 0 } ?: context.applicationInfo.icon

  companion object {
    private const val NOTICE_ID = 7401
    private const val CHANNEL = "crash-alarm"
  }
}
