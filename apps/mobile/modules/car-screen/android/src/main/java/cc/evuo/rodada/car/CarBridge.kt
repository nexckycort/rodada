package cc.evuo.rodada.car

import android.os.Handler
import android.os.Looper

internal interface CarDisplay {
  fun onConfig()
  fun onSnapshot(previous: CarSnapshot)
  fun onLine()
  fun onRoutes()
  fun onToast(text: String)
}

internal object CarBridge {
  private val main = Handler(Looper.getMainLooper())
  private val waiting = mutableListOf<Pair<String, String?>>()
  private var send: ((String, String?) -> Unit)? = null

  var display: CarDisplay? = null
    private set

  @Volatile
  var connected = false
    private set

  var config: CarConfig? = null
    private set
  var snapshot = CarSnapshot()
    private set
  var line = DoubleArray(0)
    private set
  var routes: List<CarRoute>? = null
    private set

  @Volatile
  var ownPosition: CarPosition? = null

  fun text(name: String) = config?.texts?.get(name) ?: ""

  fun connect(next: CarDisplay) {
    display = next
    connected = true
  }

  fun disconnect(old: CarDisplay) {
    if (display !== old) return
    act("disconnect")
    waiting.clear()
    send = null
    display = null
    connected = false
    ownPosition = null
    forgetJs()
  }

  fun act(type: String, value: String? = null) {
    val deliver = send
    if (deliver != null) return guarded { deliver(type, value) }
    waiting += type to value
  }

  fun attach(deliver: (String, String?) -> Unit) = onMain {
    if (!connected) return@onMain deliver("disconnect", null)
    send = deliver
    val late = waiting.toList()
    waiting.clear()
    late.forEach { (type, value) -> deliver(type, value) }
  }

  fun detach(deliver: (String, String?) -> Unit) = onMain {
    if (send !== deliver) return@onMain
    send = null
    val previous = snapshot
    forgetJs()
    display?.onSnapshot(previous)
    display?.onLine()
  }

  fun configure(next: CarConfig) = onMain {
    if (config == next) return@onMain
    config = next
    display?.onConfig()
  }

  fun show(next: CarSnapshot) = onMain {
    val previous = snapshot
    snapshot = next
    display?.onSnapshot(previous)
  }

  fun draw(next: DoubleArray) = onMain {
    line = next
    display?.onLine()
  }

  fun list(next: List<CarRoute>?) = onMain {
    routes = next
    display?.onRoutes()
  }

  fun toast(text: String) = onMain { display?.onToast(text) }

  private fun forgetJs() {
    snapshot = CarSnapshot()
    line = DoubleArray(0)
    routes = null
  }

  private fun onMain(task: () -> Unit) {
    main.post { guarded(task) }
  }
}
