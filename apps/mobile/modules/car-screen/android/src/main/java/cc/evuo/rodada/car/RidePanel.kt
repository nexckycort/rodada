package cc.evuo.rodada.car

import android.content.Context
import android.graphics.Color
import android.graphics.Rect
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView

internal class RidePanel(context: Context) : LinearLayout(context) {
  private val stats = LinearLayout(context)
  private val credit = label(context, CREDIT_SP)
  private var palette = CarPalette()

  init {
    orientation = VERTICAL
    gravity = Gravity.START
    stats.gravity = Gravity.CENTER
    stats.setPadding(dp(12), dp(6), dp(12), dp(6))
    credit.setPadding(dp(6), dp(1), dp(6), dp(1))
    addView(stats, LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT))
    addView(
      credit,
      LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT).apply { topMargin = dp(4) }
    )
    stats.visibility = View.GONE
    layoutParams = FrameLayout.LayoutParams(
      FrameLayout.LayoutParams.WRAP_CONTENT,
      FrameLayout.LayoutParams.WRAP_CONTENT,
      Gravity.BOTTOM or Gravity.START
    )
  }

  fun paint(next: CarPalette) {
    palette = next
    stats.background = card(dp(12).toFloat())
    credit.background = card(dp(4).toFloat())
    credit.setTextColor(Color.parseColor(next.foreground))
    credit.text = CarBridge.text("mapCredit")
    show(CarBridge.snapshot.stats)
  }

  fun show(next: List<CarStat>) {
    stats.visibility = if (next.isEmpty()) View.GONE else View.VISIBLE
    if (stats.childCount != next.size) {
      stats.removeAllViews()
      repeat(next.size) { stats.addView(StatView(context)) }
    }
    next.forEachIndexed { index, stat -> (stats.getChildAt(index) as StatView).show(stat) }
  }

  fun fitTo(area: Rect, surfaceHeight: Int) {
    val place = layoutParams as FrameLayout.LayoutParams
    place.leftMargin = area.left + dp(8)
    place.bottomMargin = surfaceHeight - area.bottom + dp(8)
    layoutParams = place
  }

  private fun card(radius: Float) = GradientDrawable().apply {
    setColor(Color.parseColor(palette.card))
    cornerRadius = radius
  }

  private fun dp(value: Int) = TypedValue.applyDimension(
    TypedValue.COMPLEX_UNIT_DIP,
    value.toFloat(),
    resources.displayMetrics
  ).toInt()

  private inner class StatView(context: Context) : LinearLayout(context) {
    private val value = label(context, VALUE_SP).apply { typeface = Typeface.DEFAULT_BOLD }
    private val name = label(context, LABEL_SP)

    init {
      orientation = VERTICAL
      gravity = Gravity.CENTER
      setPadding(dp(8), 0, dp(8), 0)
      addView(value)
      addView(name)
    }

    fun show(stat: CarStat) {
      value.text = stat.value
      name.text = stat.label
      value.setTextColor(Color.parseColor(palette.foreground))
      name.setTextColor(Color.parseColor(palette.muted))
    }
  }

  companion object {
    private const val VALUE_SP = 22f
    private const val LABEL_SP = 13f
    private const val CREDIT_SP = 10f

    private fun label(context: Context, sizeSp: Float) = TextView(context).apply {
      setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp)
      gravity = Gravity.CENTER
      maxLines = 1
    }
  }
}
