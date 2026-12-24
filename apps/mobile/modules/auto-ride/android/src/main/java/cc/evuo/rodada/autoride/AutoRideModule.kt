package cc.evuo.rodada.autoride

import android.content.Context
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.lang.ref.WeakReference

class AutoRideModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("RodadaAutoRide")

    Events(DISCARD_EVENT)

    OnCreate { current = WeakReference(this@AutoRideModule) }

    Function("isAvailable") {
      GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(context) == ConnectionResult.SUCCESS
    }

    AsyncFunction("enable") { startsAlone: Boolean, texts: Map<String, String>, promise: Promise ->
      AutoRideTransitions.register(context)
        .addOnSuccessListener {
          AutoRideStore(context).save(startsAlone, texts)
          promise.resolve(null)
        }
        .addOnFailureListener {
          promise.reject(CodedException("ERR_AUTO_RIDE", it.message, it))
        }
    }

    AsyncFunction("disable") {
      AutoRideStore(context).disable()
      AutoRideNotices(context).dismissAsk()
      AutoRideTransitions.unregister(context)
      return@AsyncFunction null
    }

    Function("setRecording") { recording: Boolean ->
      AutoRideStore(context).recording = recording
      if (recording) AutoRideNotices(context).dismissAsk()
    }

    Function("redeemStart") { ticket: String -> AutoRideStore(context).redeem(ticket) }
  }

  companion object {
    private const val DISCARD_EVENT = "onDiscard"
    private var current = WeakReference<AutoRideModule>(null)

    fun discard() {
      current.get()?.sendEvent(DISCARD_EVENT)
    }
  }
}
