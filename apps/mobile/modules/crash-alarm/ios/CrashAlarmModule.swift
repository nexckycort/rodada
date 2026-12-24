import ExpoModulesCore

public final class CrashAlarmModule: Module {
  private var watch: ImpactWatch?
  private var alarm: CrashAlarmSound?

  public func definition() -> ModuleDefinition {
    Name("RodadaCrashAlarm")

    Events("onImpact", "onDeadline", "onFine")

    OnDestroy {
      self.watch?.stop()
      self.alarm?.stop()
    }

    Function("isAvailable") { () -> Bool in
      ImpactWatch.isAvailable
    }

    Function("watch") { (triggerG: Double) -> Bool in
      if self.watch != nil { return true }
      let next = ImpactWatch()
      let started = next.start(triggerG: triggerG) { [weak self] window in
        self?.sendEvent("onImpact", ["window": window])
      }
      if started { self.watch = next }
      return started
    }

    Function("unwatch") {
      self.watch?.stop()
      self.watch = nil
    }

    Function("sound") { (countdownMs: Double, _: [String: String]) in
      self.alarm?.stop()
      let next = CrashAlarmSound()
      next.start(countdown: countdownMs / 1000) { [weak self] in
        self?.sendEvent("onDeadline")
      }
      self.alarm = next
    }

    Function("silence") {
      self.alarm?.stop()
      self.alarm = nil
    }
  }
}
