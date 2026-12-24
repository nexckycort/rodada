package cc.evuo.rodada.car

import android.content.Context
import androidx.annotation.DrawableRes
import androidx.car.app.model.CarColor
import androidx.car.app.model.CarIcon
import androidx.core.graphics.drawable.IconCompat

internal fun carIcon(context: Context, @DrawableRes drawable: Int): CarIcon =
  CarIcon.Builder(IconCompat.createWithResource(context, drawable)).setTint(CarColor.DEFAULT).build()

@DrawableRes
internal fun turnDrawable(kind: String) = when (kind) {
  "straight" -> R.drawable.car_straight
  "slightLeft" -> R.drawable.car_slight_left
  "left" -> R.drawable.car_left
  "sharpLeft" -> R.drawable.car_sharp_left
  "slightRight" -> R.drawable.car_slight_right
  "right" -> R.drawable.car_right
  "sharpRight" -> R.drawable.car_sharp_right
  "keepLeft" -> R.drawable.car_keep_left
  "keepRight" -> R.drawable.car_keep_right
  "uTurn" -> R.drawable.car_u_turn
  "roundabout" -> R.drawable.car_roundabout
  "ferry" -> R.drawable.car_ferry
  "via" -> R.drawable.car_via
  "arrive" -> R.drawable.car_arrive
  else -> R.drawable.car_unknown
}
