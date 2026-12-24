package cc.evuo.rodada.crash

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Handler
import android.os.HandlerThread
import android.os.PowerManager
import android.os.SystemClock
import kotlin.math.sqrt

internal class ImpactWatch(
  context: Context,
  private val triggerG: Double,
  private val onImpact: (DoubleArray) -> Unit
) : SensorEventListener {
  private val sensors = context.getSystemService(SensorManager::class.java)
  private val accelerometer = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
  private val awake = context.getSystemService(PowerManager::class.java)
    .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "rodada:impact")
  private val thread = HandlerThread("rodada-impact")
  private val ring = DoubleArray(CAPACITY * FIELDS)
  private var written = 0L
  private var closesAt = 0.0
  private var clockGap = Long.MAX_VALUE

  fun start(): Boolean {
    if (accelerometer == null) return false
    thread.start()
    val listening = sensors.registerListener(this, accelerometer, PERIOD_US, LATENCY_US, Handler(thread.looper))
    if (!listening) {
      thread.quitSafely()
      return false
    }
    awake.acquire(MAX_RIDE_MS)
    return true
  }

  fun stop() {
    sensors.unregisterListener(this)
    thread.quitSafely()
    if (awake.isHeld) awake.release()
  }

  override fun onSensorChanged(event: SensorEvent) {
    val age = SystemClock.elapsedRealtimeNanos() - event.timestamp
    clockGap = minOf(clockGap, age)
    val t = System.currentTimeMillis() - (age - clockGap) / NANOS_PER_MS
    val x = event.values[0] / GRAVITY
    val y = event.values[1] / GRAVITY
    val z = event.values[2] / GRAVITY
    val offset = (written % CAPACITY).toInt() * FIELDS
    ring[offset] = t
    ring[offset + 1] = x
    ring[offset + 2] = y
    ring[offset + 3] = z
    written++
    if (closesAt == 0.0 && sqrt(x * x + y * y + z * z) >= triggerG) closesAt = t + AFTER_MS
    if (closesAt == 0.0 || t < closesAt) return
    onImpact(window(closesAt - AFTER_MS - BEFORE_MS))
    closesAt = 0.0
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

  private fun window(from: Double): DoubleArray {
    val count = minOf(written, CAPACITY.toLong())
    return (written - count until written)
      .map { (it % CAPACITY).toInt() * FIELDS }
      .filter { ring[it] >= from }
      .flatMap { offset -> List(FIELDS) { ring[offset + it] } }
      .toDoubleArray()
  }

  companion object {
    private const val GRAVITY = 9.80665
    private const val NANOS_PER_MS = 1_000_000.0
    private const val FIELDS = 4
    private const val CAPACITY = 2_400
    private const val PERIOD_US = 10_000
    private const val LATENCY_US = 500_000
    private const val BEFORE_MS = 5_000.0
    private const val AFTER_MS = 5_000.0
    private const val MAX_RIDE_MS = 24 * 60 * 60 * 1000L

    fun isAvailable(context: Context) =
      context.getSystemService(SensorManager::class.java).getDefaultSensor(Sensor.TYPE_ACCELEROMETER) != null
  }
}
