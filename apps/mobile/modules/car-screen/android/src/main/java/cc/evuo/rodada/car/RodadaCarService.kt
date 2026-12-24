package cc.evuo.rodada.car

import android.content.pm.ApplicationInfo
import androidx.car.app.CarAppService
import androidx.car.app.Session
import androidx.car.app.validation.HostValidator

class RodadaCarService : CarAppService() {
  override fun createHostValidator(): HostValidator {
    if (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0) return HostValidator.ALLOW_ALL_HOSTS_VALIDATOR
    return HostValidator.Builder(applicationContext)
      .addAllowedHosts(androidx.car.app.R.array.hosts_allowlist_sample)
      .build()
  }

  @Deprecated("Deprecated in Java")
  override fun onCreateSession(): Session = RodadaSession()
}
