package cc.evuo.rodada.car

import android.content.Intent
import android.content.res.Configuration
import androidx.car.app.AppManager
import androidx.car.app.CarContext
import androidx.car.app.CarToast
import androidx.car.app.Screen
import androidx.car.app.ScreenManager
import androidx.car.app.Session
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner

class RodadaSession : Session(), DefaultLifecycleObserver {
  private lateinit var js: JsRuntime
  private lateinit var guidance: CarGuidance
  private lateinit var map: CarMap
  private lateinit var position: OwnPosition
  private var visible = false

  private val display = object : CarDisplay {
    override fun onConfig() {
      map.restyle()
      refresh()
    }

    override fun onSnapshot(previous: CarSnapshot) {
      val next = CarBridge.snapshot
      guidance.show(next.view.trip)
      map.showStats(next.stats)
      next.position?.let(map::moveTo)
      locate()
      if (next.view != previous.view) refresh()
    }

    override fun onLine() = map.drawLine()

    override fun onRoutes() = refresh()

    override fun onToast(text: String) = CarToast.makeText(carContext, text, CarToast.LENGTH_LONG).show()
  }

  init {
    lifecycle.addObserver(this)
  }

  override fun onCreate(owner: LifecycleOwner) {
    guidance = CarGuidance(carContext, lifecycle)
    map = CarMap(carContext)
    position = OwnPosition(carContext) { if (CarBridge.snapshot.position == null) map.moveTo(it) }
    js = JsRuntime(carContext)
    carContext.getCarService(AppManager::class.java).setSurfaceCallback(map)
    CarBridge.connect(display)
    js.start()
  }

  override fun onCreateScreen(intent: Intent): Screen {
    goTo(intent)
    return DriveScreen(carContext, map)
  }

  override fun onNewIntent(intent: Intent) = goTo(intent)

  override fun onCarConfigurationChanged(newConfiguration: Configuration) = map.restyle()

  override fun onStart(owner: LifecycleOwner) {
    visible = true
    locate()
    map.resume()
  }

  override fun onStop(owner: LifecycleOwner) {
    visible = false
    locate()
    map.pause()
  }

  override fun onDestroy(owner: LifecycleOwner) {
    position.stop()
    js.stop()
    map.release()
    guidance.leave()
    CarBridge.disconnect(display)
  }

  private fun locate() {
    if (visible && CarBridge.snapshot.position == null) return position.start()
    position.stop()
  }

  private fun refresh() = carContext.getCarService(ScreenManager::class.java).top.invalidate()

  private fun goTo(intent: Intent) {
    if (intent.action != CarContext.ACTION_NAVIGATE) return
    CarBridge.act("navigate", intent.dataString ?: return)
  }
}
