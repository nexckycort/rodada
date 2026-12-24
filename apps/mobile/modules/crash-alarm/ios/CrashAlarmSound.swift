import AVFoundation
import AudioToolbox

final class CrashAlarmSound {
  private static let soundAfter = 15.0 * 60

  private var player: AVAudioPlayer?
  private var deadline: DispatchWorkItem?
  private var end: DispatchWorkItem?

  func start(countdown: Double, onDeadline: @escaping () -> Void) {
    let session = AVAudioSession.sharedInstance()
    try? session.setCategory(.playback, options: [.duckOthers])
    try? session.setActive(true)
    player = try? AVAudioPlayer(data: Self.siren())
    player?.numberOfLoops = -1
    player?.volume = 1
    player?.play()
    AudioServicesPlaySystemSound(kSystemSoundID_Vibrate)

    let deadline = DispatchWorkItem(block: onDeadline)
    let end = DispatchWorkItem { [weak self] in self?.silence() }
    DispatchQueue.main.asyncAfter(deadline: .now() + countdown, execute: deadline)
    DispatchQueue.main.asyncAfter(deadline: .now() + countdown + Self.soundAfter, execute: end)
    self.deadline = deadline
    self.end = end
  }

  func stop() {
    deadline?.cancel()
    end?.cancel()
    silence()
  }

  private func silence() {
    guard let player else { return }
    player.stop()
    self.player = nil
    try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
  }

  private static func siren() -> Data {
    let rate = 22_050
    let samples = (0..<rate).map { index -> Int16 in
      let time = Double(index) / Double(rate)
      let pitch = time < 0.5 ? 960.0 : 760.0
      return Int16(sin(2 * .pi * pitch * time) * 30_000)
    }
    let bytes = UInt32(samples.count * 2)
    var wav = Data("RIFF".utf8)
    append(36 + bytes, to: &wav)
    wav.append(Data("WAVEfmt ".utf8))
    append(UInt32(16), to: &wav)
    append(UInt16(1), to: &wav)
    append(UInt16(1), to: &wav)
    append(UInt32(rate), to: &wav)
    append(UInt32(rate * 2), to: &wav)
    append(UInt16(2), to: &wav)
    append(UInt16(16), to: &wav)
    wav.append(Data("data".utf8))
    append(bytes, to: &wav)
    samples.forEach { append($0, to: &wav) }
    return wav
  }

  private static func append<T: FixedWidthInteger>(_ value: T, to data: inout Data) {
    withUnsafeBytes(of: value.littleEndian) { data.append(contentsOf: $0) }
  }
}
