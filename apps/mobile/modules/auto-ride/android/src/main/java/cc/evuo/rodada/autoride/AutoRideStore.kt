package cc.evuo.rodada.autoride

import android.content.Context
import android.content.SharedPreferences
import androidx.core.content.edit
import java.util.UUID

internal class AutoRideStore(context: Context) {
  private val prefs: SharedPreferences =
    context.applicationContext.getSharedPreferences("rodada-auto-ride", Context.MODE_PRIVATE)

  val enabled get() = prefs.getBoolean("enabled", false)

  val startsAlone get() = prefs.getBoolean("startsAlone", false)

  var recording
    get() = prefs.getBoolean("recording", false)
    set(value) = prefs.edit { putBoolean("recording", value) }

  var quietUntil
    get() = prefs.getLong("quietUntil", 0)
    set(value) = prefs.edit { putLong("quietUntil", value) }

  fun text(name: String) = prefs.getString("text.$name", null) ?: ""

  fun save(startsAlone: Boolean, texts: Map<String, String>) = prefs.edit {
    putBoolean("enabled", true)
    putBoolean("startsAlone", startsAlone)
    texts.forEach { (name, value) -> putString("text.$name", value) }
  }

  fun disable() = prefs.edit { putBoolean("enabled", false) }

  fun newTicket(): String {
    val ticket = UUID.randomUUID().toString()
    prefs.edit { putString("ticket", ticket) }
    return ticket
  }

  fun redeem(ticket: String): Boolean {
    if (prefs.getString("ticket", null) != ticket) return false
    prefs.edit { remove("ticket") }
    return true
  }
}
