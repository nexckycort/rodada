@file:Suppress("DEPRECATION")

package cc.evuo.rodada.car

import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.constraints.ConstraintManager
import androidx.car.app.model.Action
import androidx.car.app.model.ItemList
import androidx.car.app.model.ListTemplate
import androidx.car.app.model.Row
import androidx.car.app.model.Template

internal class RoutesScreen(context: CarContext) : Screen(context) {
  init {
    CarBridge.act("routes")
  }

  override fun onGetTemplate(): Template {
    val template = ListTemplate.Builder()
      .setTitle(CarBridge.text("routesTitle"))
      .setHeaderAction(Action.BACK)
    val routes = CarBridge.routes ?: return template.setLoading(true).build()
    val limit = carContext.getCarService(ConstraintManager::class.java)
      .getContentLimit(ConstraintManager.CONTENT_LIMIT_TYPE_LIST)
    val items = ItemList.Builder().setNoItemsMessage(CarBridge.text("noRoutes"))
    routes.take(limit).forEach { items.addItem(row(it)) }
    return template.setSingleList(items.build()).build()
  }

  private fun row(route: CarRoute) = Row.Builder()
    .setTitle(route.name.ifBlank { CarBridge.text("routesTitle") })
    .addText(route.detail)
    .setOnClickListener {
      CarBridge.act("follow", route.id)
      screenManager.popToRoot()
    }
    .build()
}
