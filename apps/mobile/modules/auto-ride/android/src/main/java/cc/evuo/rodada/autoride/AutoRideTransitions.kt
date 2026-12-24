package cc.evuo.rodada.autoride

import android.annotation.SuppressLint
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import com.google.android.gms.location.ActivityRecognition
import com.google.android.gms.location.ActivityTransition
import com.google.android.gms.location.ActivityTransitionRequest
import com.google.android.gms.location.DetectedActivity
import com.google.android.gms.tasks.Task

internal object AutoRideTransitions {
  @SuppressLint("MissingPermission")
  fun register(context: Context): Task<Void> {
    val entersVehicle = ActivityTransition.Builder()
      .setActivityType(DetectedActivity.IN_VEHICLE)
      .setActivityTransition(ActivityTransition.ACTIVITY_TRANSITION_ENTER)
      .build()
    return ActivityRecognition.getClient(context)
      .requestActivityTransitionUpdates(ActivityTransitionRequest(listOf(entersVehicle)), callback(context))
  }

  @SuppressLint("MissingPermission")
  fun unregister(context: Context): Task<Void> =
    ActivityRecognition.getClient(context).removeActivityTransitionUpdates(callback(context))

  private fun callback(context: Context): PendingIntent {
    val mutable = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
    return PendingIntent.getBroadcast(
      context,
      0,
      Intent(context, AutoRideReceiver::class.java).setAction(AutoRideReceiver.TRANSITION),
      PendingIntent.FLAG_UPDATE_CURRENT or mutable
    )
  }
}
