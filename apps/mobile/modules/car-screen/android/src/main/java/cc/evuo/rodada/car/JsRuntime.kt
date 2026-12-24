package cc.evuo.rodada.car

import android.content.Context
import com.facebook.react.ReactApplication
import com.facebook.react.ReactInstanceEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactContext
import com.facebook.react.bridge.UiThreadUtil
import com.facebook.react.jstasks.HeadlessJsTaskConfig
import com.facebook.react.jstasks.HeadlessJsTaskContext

internal class JsRuntime(context: Context) : ReactInstanceEventListener {
  private val host = (context.applicationContext as ReactApplication).reactHost

  fun start() {
    val react = host ?: return
    react.addReactInstanceEventListener(this)
    val running = react.currentReactContext ?: return guarded { react.start() }
    run(running)
  }

  fun stop() {
    host?.removeReactInstanceEventListener(this)
  }

  override fun onReactContextInitialized(context: ReactContext) {
    run(context)
  }

  private fun run(context: ReactContext) = UiThreadUtil.runOnUiThread {
    guarded {
      HeadlessJsTaskContext.getInstance(context)
        .startTask(HeadlessJsTaskConfig(CAR_TASK, Arguments.createMap(), 0, true))
    }
  }

  companion object {
    private const val CAR_TASK = "RodadaCar"
  }
}
