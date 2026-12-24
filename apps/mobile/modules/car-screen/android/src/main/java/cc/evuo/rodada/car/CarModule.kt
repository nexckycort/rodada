package cc.evuo.rodada.car

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class CarModule : Module() {
  private val context: Context
    get() = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()

  private val deliver: (String, String?) -> Unit = { type, value ->
    sendEvent(ACTION_EVENT, mapOf("type" to type, "value" to value))
  }

  private val voice by lazy { CarVoice(context) }

  override fun definition() = ModuleDefinition {
    Name("RodadaCar")

    Events(ACTION_EVENT)

    OnDestroy { CarBridge.detach(deliver) }

    Function("isConnected") { CarBridge.connected }

    Function("attach") { CarBridge.attach(deliver) }

    Function("configure") { config: CarConfig ->
      CarBridge.configure(config)
      voice.prepare(config.language)
    }

    Function("show") { snapshot: CarSnapshot -> CarBridge.show(snapshot) }

    Function("draw") { line: DoubleArray -> CarBridge.draw(line) }

    Function("list") { routes: List<CarRoute>? -> CarBridge.list(routes) }

    Function("toast") { text: String -> CarBridge.toast(text) }

    Function("position") { CarBridge.ownPosition }

    Function("startRide") { CarRideService.start(context) }

    Function("say") { text: String -> CarBridge.connected && voice.say(text) }

    Function("hush") { voice.hush() }
  }

  companion object {
    private const val ACTION_EVENT = "onAction"
  }
}
