package cc.evuo.rodada.car

import android.app.Presentation
import android.graphics.Color
import android.graphics.Point
import android.graphics.Rect
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.widget.FrameLayout
import androidx.car.app.CarContext
import androidx.car.app.SurfaceCallback
import androidx.car.app.SurfaceContainer
import kotlin.math.ln
import org.maplibre.android.MapLibre
import org.maplibre.android.camera.CameraPosition
import org.maplibre.android.camera.CameraUpdateFactory
import org.maplibre.android.geometry.LatLng
import org.maplibre.android.maps.MapLibreMap
import org.maplibre.android.maps.MapLibreMapOptions
import org.maplibre.android.maps.MapView
import org.maplibre.android.maps.Style

internal class CarMap(private val context: CarContext) : SurfaceCallback {
  private var display: VirtualDisplay? = null
  private var presentation: Presentation? = null
  private var view: MapView? = null
  private var map: MapLibreMap? = null
  private var panel: RidePanel? = null
  private var layers: MapLayers? = null
  private var height = 0
  private var visibleArea = Rect()
  private var position: CarPosition? = null
  private var bearing = 0.0
  private var zoom = FOLLOW_ZOOM
  private var following = true
  private var resumed = false

  override fun onSurfaceAvailable(container: SurfaceContainer) {
    release()
    guarded { open(container) }
  }

  override fun onSurfaceDestroyed(container: SurfaceContainer) = release()

  override fun onVisibleAreaChanged(area: Rect) {
    if (area.isEmpty) return
    visibleArea = area
    follow(0)
  }

  override fun onStableAreaChanged(area: Rect) {
    if (!area.isEmpty) panel?.fitTo(area, height)
  }

  override fun onScroll(distanceX: Float, distanceY: Float) {
    following = false
    map?.scrollBy(-distanceX, -distanceY)
  }

  override fun onScale(focusX: Float, focusY: Float, scaleFactor: Float) {
    if (!scaleFactor.isFinite() || scaleFactor <= 0f) return
    val change = ln(scaleFactor.toDouble()) / ln(2.0)
    if (following) return zoom(change)
    map?.moveCamera(CameraUpdateFactory.zoomBy(change, Point(focusX.toInt(), focusY.toInt())))
  }

  fun pan(panning: Boolean) {
    if (!panning) return recenter()
    following = false
  }

  fun zoom(change: Double) {
    if (!following) {
      map?.easeCamera(CameraUpdateFactory.zoomBy(change), QUICK_MS)
      return
    }
    zoom = (zoom + change).coerceIn(MIN_ZOOM, MAX_ZOOM)
    follow(QUICK_MS)
  }

  fun recenter() {
    following = true
    zoom = FOLLOW_ZOOM
    follow(QUICK_MS)
  }

  fun moveTo(next: CarPosition) {
    if (next == position) return
    position = next
    bearing = next.heading ?: bearing
    layers?.moveRider(next)
    follow(FOLLOW_MS)
  }

  fun showStats(stats: List<CarStat>) {
    panel?.show(stats)
  }

  fun drawLine() {
    layers?.drawLine(CarBridge.line)
  }

  fun restyle() {
    val config = CarBridge.config ?: return
    val palette = if (context.isDarkMode) config.dark else config.light
    panel?.paint(palette)
    layers = null
    map?.setStyle(Style.Builder().fromUri(palette.style)) { style ->
      layers = MapLayers(style, palette).also {
        it.drawLine(CarBridge.line)
        position?.let(it::moveRider)
      }
    }
  }

  fun resume() {
    resumed = true
    view?.onStart()
    view?.onResume()
  }

  fun pause() {
    resumed = false
    view?.onPause()
    view?.onStop()
  }

  fun release() {
    val closing = view
    view = null
    map = null
    layers = null
    panel = null
    if (closing != null) {
      if (resumed) {
        closing.onPause()
        closing.onStop()
      }
      closing.onDestroy()
    }
    presentation?.dismiss()
    presentation = null
    display?.release()
    display = null
  }

  private fun open(container: SurfaceContainer) {
    val surface = container.surface ?: return
    MapLibre.getInstance(context.applicationContext)
    height = container.height
    val screen = context.getSystemService(DisplayManager::class.java)
      .createVirtualDisplay("Rodada", container.width, container.height, container.dpi, surface, 0)
    display = screen
    val window = Presentation(context, screen.display)
    presentation = window
    val opened = MapView(window.context, options(window))
    val stats = RidePanel(window.context)
    view = opened
    panel = stats
    window.setContentView(
      FrameLayout(window.context).apply {
        addView(opened)
        addView(stats)
      }
    )
    window.show()
    opened.onCreate(null)
    if (resumed) {
      opened.onStart()
      opened.onResume()
    }
    opened.getMapAsync { ready ->
      if (view !== opened) return@getMapAsync
      map = ready
      guarded {
        restyle()
        follow(0)
      }
    }
  }

  private fun options(window: Presentation) = MapLibreMapOptions.createFromAttributes(window.context)
    .textureMode(true)
    .attributionEnabled(false)
    .logoEnabled(false)
    .compassEnabled(false)
    .foregroundLoadColor(Color.TRANSPARENT)

  private fun follow(durationMs: Int) {
    val target = position ?: return
    val moving = map ?: return
    if (!following) return
    val update = CameraUpdateFactory.newCameraPosition(
      CameraPosition.Builder()
        .target(LatLng(target.lat, target.lon))
        .zoom(zoom)
        .bearing(bearing)
        .tilt(TILT)
        .padding(padding(moving))
        .build()
    )
    if (durationMs == 0) return moving.moveCamera(update)
    moving.easeCamera(update, durationMs)
  }

  private fun padding(moving: MapLibreMap): DoubleArray {
    if (visibleArea.isEmpty) return doubleArrayOf(0.0, 0.0, 0.0, 0.0)
    return doubleArrayOf(
      visibleArea.left.toDouble(),
      visibleArea.top + visibleArea.height() * AHEAD,
      (moving.width - visibleArea.right).coerceAtLeast(0f).toDouble(),
      (moving.height - visibleArea.bottom).coerceAtLeast(0f).toDouble()
    )
  }

  companion object {
    private const val FOLLOW_ZOOM = 16.0
    private const val MIN_ZOOM = 8.0
    private const val MAX_ZOOM = 18.0
    private const val TILT = 40.0
    private const val AHEAD = 0.4
    private const val FOLLOW_MS = 900
    private const val QUICK_MS = 300
  }
}
