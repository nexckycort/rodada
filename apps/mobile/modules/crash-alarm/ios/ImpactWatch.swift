import CoreMotion

final class ImpactWatch {
  private static let capacity = 2_400
  private static let beforeMs = 5_000.0
  private static let afterMs = 5_000.0

  private let manager = CMMotionManager()
  private let queue = OperationQueue()
  private var ring: [[Double]] = []
  private var closesAt: Double?

  static var isAvailable: Bool { CMMotionManager().isAccelerometerAvailable }

  func start(triggerG: Double, onImpact: @escaping ([Double]) -> Void) -> Bool {
    guard manager.isAccelerometerAvailable else { return false }
    queue.maxConcurrentOperationCount = 1
    manager.accelerometerUpdateInterval = 0.01
    manager.startAccelerometerUpdates(to: queue) { [weak self] data, _ in
      guard let self, let data else { return }
      self.add(data, triggerG: triggerG, onImpact: onImpact)
    }
    return true
  }

  func stop() {
    manager.stopAccelerometerUpdates()
  }

  private func add(_ data: CMAccelerometerData, triggerG: Double, onImpact: ([Double]) -> Void) {
    let age = ProcessInfo.processInfo.systemUptime - data.timestamp
    let t = (Date().timeIntervalSince1970 - age) * 1000
    let a = data.acceleration
    ring.append([t, a.x, a.y, a.z])
    if ring.count > 2 * Self.capacity { ring.removeFirst(ring.count - Self.capacity) }
    if closesAt == nil, (a.x * a.x + a.y * a.y + a.z * a.z).squareRoot() >= triggerG {
      closesAt = t + Self.afterMs
    }
    guard let end = closesAt, t >= end else { return }
    let from = end - Self.afterMs - Self.beforeMs
    onImpact(ring.filter { $0[0] >= from }.flatMap { $0 })
    closesAt = nil
  }
}
