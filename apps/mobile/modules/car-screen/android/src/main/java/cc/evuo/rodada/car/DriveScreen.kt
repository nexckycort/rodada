package cc.evuo.rodada.car

import android.Manifest
import android.util.Log
import androidx.annotation.DrawableRes
import androidx.car.app.CarContext
import androidx.car.app.CarToast
import androidx.car.app.Screen
import androidx.car.app.model.Action
import androidx.car.app.model.ActionStrip
import androidx.car.app.model.Template
import androidx.car.app.navigation.model.MessageInfo
import androidx.car.app.navigation.model.NavigationTemplate
import androidx.car.app.navigation.model.RoutingInfo

internal class DriveScreen(context: CarContext, private val map: CarMap) : Screen(context) {
  private val mapper = CarTripMapper(context)

  override fun onGetTemplate(): Template = runCatching(::drive)
    .onFailure { Log.w(TAG, "The car screen could not be drawn", it) }
    .getOrElse {
      NavigationTemplate.Builder()
        .setActionStrip(ActionStrip.Builder().addAction(Action.APP_ICON).build())
        .build()
    }

  private fun drive(): NavigationTemplate {
    val view = CarBridge.snapshot.view
    val template = NavigationTemplate.Builder()
      .setActionStrip(actions(view))
      .setMapActionStrip(mapActions())
      .setPanModeListener { panning -> map.pan(panning) }
    info(view)?.let(template::setNavigationInfo)
    view.trip?.let(mapper::estimate)?.let(template::setDestinationTravelEstimate)
    return template.build()
  }

  private fun info(view: CarView): NavigationTemplate.NavigationInfo? {
    if (view.status == "loading") return RoutingInfo.Builder().setLoading(true).build()
    return view.trip?.turn?.let(mapper::routing) ?: view.message?.let(::messageInfo)
  }

  private fun messageInfo(message: CarMessage): MessageInfo {
    val info = MessageInfo.Builder(message.title)
    message.text?.let { info.setText(it) }
    return info.build()
  }

  private fun actions(view: CarView): ActionStrip {
    val strip = ActionStrip.Builder()
    when (view.status) {
      "idle" -> strip.addAction(button("start", R.drawable.car_record) { startRide() })
      "recording" -> strip.addAction(rideButton(view, "pause", R.drawable.car_pause) { CarBridge.act("pause") })
      "paused" -> strip.addAction(rideButton(view, "resume", R.drawable.car_resume) { CarBridge.act("resume") })
      else -> return strip.addAction(Action.APP_ICON).build()
    }
    if (view.status != "idle")
      strip.addAction(button("finish", R.drawable.car_finish) { screenManager.push(FinishScreen(carContext)) })
    if (view.following)
      strip.addAction(iconButton(R.drawable.car_close) { CarBridge.act("stopFollowing") })
    if (!view.following)
      strip.addAction(button("routes", R.drawable.car_unknown) { screenManager.push(RoutesScreen(carContext)) })
    return strip.build()
  }

  private fun mapActions() = ActionStrip.Builder()
    .addAction(Action.PAN)
    .addAction(iconButton(R.drawable.car_zoom_in) { map.zoom(1.0) })
    .addAction(iconButton(R.drawable.car_zoom_out) { map.zoom(-1.0) })
    .addAction(iconButton(R.drawable.car_recenter) { map.recenter() })
    .build()

  private fun rideButton(view: CarView, text: String, @DrawableRes icon: Int, onClick: () -> Unit) =
    if (view.following) iconButton(icon, onClick) else button(text, icon, onClick)

  private fun button(text: String, @DrawableRes icon: Int, onClick: () -> Unit) = Action.Builder()
    .setTitle(CarBridge.text(text))
    .setIcon(carIcon(carContext, icon))
    .setOnClickListener(onClick)
    .build()

  private fun iconButton(@DrawableRes icon: Int, onClick: () -> Unit) = Action.Builder()
    .setIcon(carIcon(carContext, icon))
    .setOnClickListener(onClick)
    .build()

  private fun startRide() {
    if (OwnPosition.canLocate(carContext)) return CarBridge.act("start")
    CarToast.makeText(carContext, CarBridge.text("allowOnPhone"), CarToast.LENGTH_LONG).show()
    carContext.requestPermissions(
      listOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)
    ) { granted, _ ->
      if (Manifest.permission.ACCESS_FINE_LOCATION in granted) CarBridge.act("start")
    }
  }
}
