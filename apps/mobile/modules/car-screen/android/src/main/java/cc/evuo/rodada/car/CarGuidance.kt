package cc.evuo.rodada.car

import androidx.car.app.CarContext
import androidx.car.app.navigation.NavigationManager
import androidx.car.app.navigation.NavigationManagerCallback
import androidx.lifecycle.Lifecycle

internal class CarGuidance(context: CarContext, private val lifecycle: Lifecycle) {
  private val manager = context.getCarService(NavigationManager::class.java)
  private val mapper = CarTripMapper(context)
  private val notice = TurnNotice(context)
  private var shown: CarTrip? = null
  private var yielded = false

  init {
    manager.setNavigationManagerCallback(
      object : NavigationManagerCallback {
        override fun onStopNavigation() {
          notice.dismiss()
          if (lifecycle.currentState == Lifecycle.State.DESTROYED) return
          shown = null
          yielded = true
          CarBridge.act("stopFollowing")
        }

        override fun onAutoDriveEnabled() = CarBridge.act("testDrive")
      }
    )
  }

  fun show(trip: CarTrip?) {
    if (trip == null) {
      yielded = false
      return end()
    }
    if (yielded || trip == shown) return
    if (shown == null) manager.navigationStarted()
    shown = trip
    manager.updateTrip(mapper.trip(trip))
    notice.show(trip.turn, onScreen = lifecycle.currentState.isAtLeast(Lifecycle.State.STARTED))
  }

  fun leave() = notice.dismiss()

  private fun end() {
    if (shown == null) return
    shown = null
    notice.dismiss()
    manager.navigationEnded()
  }
}
