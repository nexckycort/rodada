package cc.evuo.rodada.car

import android.graphics.Color
import org.maplibre.android.maps.Style
import org.maplibre.android.style.layers.CircleLayer
import org.maplibre.android.style.layers.LineLayer
import org.maplibre.android.style.layers.Property
import org.maplibre.android.style.layers.PropertyFactory
import org.maplibre.android.style.sources.GeoJsonSource
import org.maplibre.geojson.LineString
import org.maplibre.geojson.Point

internal class MapLayers(style: Style, palette: CarPalette) {
  private val line = GeoJsonSource("car-line")
  private val rider = GeoJsonSource("car-rider")

  init {
    style.addSource(line)
    style.addSource(rider)
    style.addLayer(lineLayer("car-line-casing", palette.routeCasing, 12f))
    style.addLayer(lineLayer("car-line-fill", palette.route, 7f))
    style.addLayer(
      CircleLayer("car-rider-dot", "car-rider").withProperties(
        PropertyFactory.circleRadius(10f),
        PropertyFactory.circleColor(Color.parseColor(palette.rider)),
        PropertyFactory.circleStrokeColor(Color.parseColor(palette.riderCasing)),
        PropertyFactory.circleStrokeWidth(4f)
      )
    )
  }

  fun drawLine(lonLat: DoubleArray) = line.setGeoJson(
    LineString.fromLngLats(
      (0 until lonLat.size / 2).map { Point.fromLngLat(lonLat[it * 2], lonLat[it * 2 + 1]) }
    )
  )

  fun moveRider(position: CarPosition) = rider.setGeoJson(Point.fromLngLat(position.lon, position.lat))

  private fun lineLayer(id: String, color: String, width: Float) = LineLayer(id, "car-line").withProperties(
    PropertyFactory.lineCap(Property.LINE_CAP_ROUND),
    PropertyFactory.lineJoin(Property.LINE_JOIN_ROUND),
    PropertyFactory.lineColor(Color.parseColor(color)),
    PropertyFactory.lineWidth(width)
  )
}
