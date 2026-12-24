package cc.evuo.rodada.crash

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class CrashAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) = CrashAlarmModule.dismissFromNotice()
}
