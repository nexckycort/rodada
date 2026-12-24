package cc.evuo.rodada.car

import android.content.Context
import androidx.car.app.model.Distance
import androidx.car.app.navigation.model.Destination
import androidx.car.app.navigation.model.Maneuver
import androidx.car.app.navigation.model.RoutingInfo
import androidx.car.app.navigation.model.Step
import androidx.car.app.navigation.model.TravelEstimate
import androidx.car.app.navigation.model.Trip
import java.time.Instant
import java.time.ZoneId
import java.time.ZonedDateTime

internal class CarTripMapper(private val context: Context) {
  fun routing(turn: CarTurn): RoutingInfo {
    val info = RoutingInfo.Builder().setCurrentStep(step(turn.step), distance(turn.distance))
    turn.next?.let { info.setNextStep(step(it)) }
    return info.build()
  }

  fun trip(trip: CarTrip): Trip {
    val next = Trip.Builder().setLoading(trip.searching)
    estimate(trip)?.let {
      next.addDestination(Destination.Builder().setName(trip.destination).build(), it)
    }
    if (trip.searching) return next.build()
    trip.turn?.let {
      next.addStep(step(it.step), TravelEstimate.Builder(distance(it.distance), time(it.reachesAt)).build())
    }
    return next.build()
  }

  fun estimate(trip: CarTrip): TravelEstimate? {
    val arrivesAt = trip.arrivesAt ?: return null
    val estimate = TravelEstimate.Builder(distance(trip.remaining), time(arrivesAt))
    trip.remainingS?.let { estimate.setRemainingTimeSeconds(it.toLong()) }
    return estimate.build()
  }

  private fun step(step: CarStep): Step {
    val next = Step.Builder(step.cue).setManeuver(maneuver(step))
    step.road?.let { next.setRoad(it) }
    return next.build()
  }

  private fun maneuver(step: CarStep): Maneuver {
    val exit = step.exit?.takeIf { it > 0 }
    val maneuver = Maneuver.Builder(if (step.kind == "roundabout") roundabout(exit) else typeOf(step.kind))
      .setIcon(carIcon(context, turnDrawable(step.kind)))
    if (step.kind == "roundabout" && exit != null) maneuver.setRoundaboutExitNumber(exit)
    return maneuver.build()
  }

  private fun roundabout(exit: Int?) =
    if (exit == null) Maneuver.TYPE_ROUNDABOUT_ENTER_CCW else Maneuver.TYPE_ROUNDABOUT_ENTER_AND_EXIT_CCW

  private fun typeOf(kind: String) = when (kind) {
    "straight" -> Maneuver.TYPE_STRAIGHT
    "slightLeft" -> Maneuver.TYPE_TURN_SLIGHT_LEFT
    "left" -> Maneuver.TYPE_TURN_NORMAL_LEFT
    "sharpLeft" -> Maneuver.TYPE_TURN_SHARP_LEFT
    "slightRight" -> Maneuver.TYPE_TURN_SLIGHT_RIGHT
    "right" -> Maneuver.TYPE_TURN_NORMAL_RIGHT
    "sharpRight" -> Maneuver.TYPE_TURN_SHARP_RIGHT
    "keepLeft" -> Maneuver.TYPE_KEEP_LEFT
    "keepRight" -> Maneuver.TYPE_KEEP_RIGHT
    "uTurn" -> Maneuver.TYPE_U_TURN_LEFT
    "ferry" -> Maneuver.TYPE_FERRY_BOAT
    "via", "arrive" -> Maneuver.TYPE_DESTINATION
    else -> Maneuver.TYPE_UNKNOWN
  }

  private fun distance(distance: CarDistance) = Distance.create(
    distance.value,
    when (distance.unit) {
      "km" -> Distance.UNIT_KILOMETERS_P1
      "mi" -> Distance.UNIT_MILES_P1
      "ft" -> Distance.UNIT_FEET
      else -> Distance.UNIT_METERS
    }
  )

  private fun time(ms: Double): ZonedDateTime =
    ZonedDateTime.ofInstant(Instant.ofEpochMilli(ms.toLong()), ZoneId.systemDefault())
}
