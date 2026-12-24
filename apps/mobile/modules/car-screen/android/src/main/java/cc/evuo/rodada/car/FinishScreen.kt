@file:Suppress("DEPRECATION")

package cc.evuo.rodada.car

import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.model.Action
import androidx.car.app.model.MessageTemplate
import androidx.car.app.model.Template

internal class FinishScreen(context: CarContext) : Screen(context) {
  override fun onGetTemplate(): Template = MessageTemplate.Builder(CarBridge.text("finishBody").ifEmpty { " " })
    .setTitle(CarBridge.text("finishTitle"))
    .setHeaderAction(Action.BACK)
    .addAction(choice("finish") { CarBridge.act("finish") })
    .addAction(choice("keepRiding") {})
    .build()

  private fun choice(text: String, onClick: () -> Unit) = Action.Builder()
    .setTitle(CarBridge.text(text))
    .setOnClickListener {
      onClick()
      screenManager.popToRoot()
    }
    .build()
}
