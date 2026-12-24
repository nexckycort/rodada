package cc.evuo.rodada.car

import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

internal data class CarPalette(
  @Field val style: String = "",
  @Field val card: String = "#000000",
  @Field val foreground: String = "#FFFFFF",
  @Field val muted: String = "#FFFFFF",
  @Field val route: String = "#FFFFFF",
  @Field val routeCasing: String = "#000000",
  @Field val rider: String = "#FFFFFF",
  @Field val riderCasing: String = "#000000"
) : Record

internal data class CarConfig(
  @Field val texts: Map<String, String> = emptyMap(),
  @Field val light: CarPalette = CarPalette(),
  @Field val dark: CarPalette = CarPalette(),
  @Field val language: String = "es"
) : Record

internal data class CarDistance(
  @Field val value: Double = 0.0,
  @Field val unit: String = "m"
) : Record

internal data class CarStep(
  @Field val kind: String = "unknown",
  @Field val exit: Int? = null,
  @Field val cue: String = "",
  @Field val road: String? = null
) : Record

internal data class CarTurn(
  @Field val step: CarStep = CarStep(),
  @Field val distance: CarDistance = CarDistance(),
  @Field val reachesAt: Double = 0.0,
  @Field val next: CarStep? = null,
  @Field val notice: String = "",
  @Field val close: Boolean = false
) : Record

internal data class CarTrip(
  @Field val destination: String = "",
  @Field val searching: Boolean = false,
  @Field val turn: CarTurn? = null,
  @Field val remaining: CarDistance = CarDistance(),
  @Field val remainingS: Double? = null,
  @Field val arrivesAt: Double? = null
) : Record

internal data class CarMessage(
  @Field val title: String = "",
  @Field val text: String? = null
) : Record

internal data class CarView(
  @Field val status: String = "loading",
  @Field val following: Boolean = false,
  @Field val message: CarMessage? = null,
  @Field val trip: CarTrip? = null
) : Record

internal data class CarStat(
  @Field val label: String = "",
  @Field val value: String = ""
) : Record

internal data class CarPosition(
  @Field val lat: Double = 0.0,
  @Field val lon: Double = 0.0,
  @Field val heading: Double? = null
) : Record

internal data class CarSnapshot(
  @Field val view: CarView = CarView(),
  @Field val stats: List<CarStat> = emptyList(),
  @Field val position: CarPosition? = null
) : Record

internal data class CarRoute(
  @Field val id: String = "",
  @Field val name: String = "",
  @Field val detail: String = ""
) : Record
