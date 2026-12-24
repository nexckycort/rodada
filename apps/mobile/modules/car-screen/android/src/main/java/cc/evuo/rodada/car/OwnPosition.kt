package cc.evuo.rodada.car

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.Looper
import androidx.core.content.ContextCompat

internal class OwnPosition(private val context: Context, private val onMove: (CarPosition) -> Unit) :
  LocationListener {
  private val locations = context.getSystemService(LocationManager::class.java)
  private var listening = false

  @SuppressLint("MissingPermission")
  fun start() {
    if (listening || !canLocate(context)) return
    val provider = providers().firstOrNull { it in locations.allProviders } ?: return
    listening = true
    locations.getLastKnownLocation(provider)?.let(::onLocationChanged)
    locations.requestLocationUpdates(provider, 1_000L, 0f, this, Looper.getMainLooper())
  }

  fun stop() {
    if (!listening) return
    listening = false
    locations.removeUpdates(this)
  }

  override fun onLocationChanged(location: Location) {
    val heading = if (location.hasBearing() && location.speed > MOVING_MPS) location.bearing.toDouble() else null
    val position = CarPosition(location.latitude, location.longitude, heading)
    CarBridge.ownPosition = position
    onMove(position)
  }

  @Deprecated("Deprecated in Java")
  override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) = Unit

  override fun onProviderEnabled(provider: String) = Unit

  override fun onProviderDisabled(provider: String) = Unit

  private fun providers() = listOfNotNull(
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) LocationManager.FUSED_PROVIDER else null,
    LocationManager.GPS_PROVIDER
  )

  companion object {
    private const val MOVING_MPS = 2f

    fun canLocate(context: Context) =
      ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) ==
        PackageManager.PERMISSION_GRANTED
  }
}
