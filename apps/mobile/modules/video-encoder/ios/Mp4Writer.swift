import AVFoundation
import CoreVideo

enum VideoError: Error, LocalizedError {
  case noVideo
  case wrongSize
  case stalled
  case writer(String)
  case unreadablePhoto

  var errorDescription: String? {
    switch self {
    case .noVideo: return "There is no video in progress"
    case .wrongSize: return "The frame does not match the video size"
    case .stalled: return "The encoder stopped answering"
    case .writer(let reason): return reason
    case .unreadablePhoto: return "Unreadable photo"
    }
  }
}

final class Mp4Writer {
  private static let stallS = 10.0

  private let url: URL
  private let width: Int
  private let height: Int
  private let fps: Int32
  private let writer: AVAssetWriter
  private let input: AVAssetWriterInput
  private let adaptor: AVAssetWriterInputPixelBufferAdaptor
  private var frame: CVPixelBuffer?
  private var frameCount: Int64 = 0

  init(url: URL, width: Int, height: Int, fps: Int, bitRate: Int) throws {
    self.url = url
    self.width = width
    self.height = height
    self.fps = Int32(fps)
    try? FileManager.default.removeItem(at: url)
    writer = try AVAssetWriter(outputURL: url, fileType: .mp4)
    writer.shouldOptimizeForNetworkUse = true
    input = AVAssetWriterInput(mediaType: .video, outputSettings: [
      AVVideoCodecKey: AVVideoCodecType.h264,
      AVVideoWidthKey: width,
      AVVideoHeightKey: height,
      AVVideoColorPropertiesKey: [
        AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2,
        AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2,
        AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2
      ],
      AVVideoCompressionPropertiesKey: [
        AVVideoAverageBitRateKey: bitRate,
        AVVideoExpectedSourceFrameRateKey: fps,
        AVVideoMaxKeyFrameIntervalKey: fps,
        AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel
      ]
    ])
    input.expectsMediaDataInRealTime = false
    adaptor = AVAssetWriterInputPixelBufferAdaptor(
      assetWriterInput: input,
      sourcePixelBufferAttributes: [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
        kCVPixelBufferWidthKey as String: width,
        kCVPixelBufferHeightKey as String: height
      ]
    )
    writer.add(input)
    guard writer.startWriting() else { throw failure() }
    writer.startSession(atSourceTime: .zero)
  }

  func push(_ pixels: UnsafeRawPointer, byteLength: Int) throws {
    let rowBytes = width * 4
    guard byteLength == rowBytes * height else { throw VideoError.wrongSize }
    guard let pool = adaptor.pixelBufferPool else { throw failure() }
    var created: CVPixelBuffer?
    CVPixelBufferPoolCreatePixelBuffer(nil, pool, &created)
    guard let buffer = created else { throw failure() }
    CVPixelBufferLockBaseAddress(buffer, [])
    defer { CVPixelBufferUnlockBaseAddress(buffer, []) }
    guard let target = CVPixelBufferGetBaseAddress(buffer) else { throw failure() }
    let targetRowBytes = CVPixelBufferGetBytesPerRow(buffer)
    for row in 0..<height {
      memcpy(target + row * targetRowBytes, pixels + row * rowBytes, rowBytes)
    }
    frame = buffer
  }

  func encode() throws {
    guard let buffer = frame else { throw VideoError.noVideo }
    let deadline = Date().addingTimeInterval(Self.stallS)
    while !input.isReadyForMoreMediaData {
      guard writer.status == .writing else { throw failure() }
      guard Date() < deadline else { throw VideoError.stalled }
      Thread.sleep(forTimeInterval: 0.002)
    }
    let time = CMTime(value: frameCount, timescale: fps)
    guard adaptor.append(buffer, withPresentationTime: time) else { throw failure() }
    frameCount += 1
    frame = nil
  }

  func finish() throws {
    input.markAsFinished()
    let done = DispatchSemaphore(value: 0)
    writer.finishWriting { done.signal() }
    guard done.wait(timeout: .now() + Self.stallS) == .success else { throw VideoError.stalled }
    guard writer.status == .completed else { throw failure() }
  }

  func cancel() {
    if writer.status == .writing { writer.cancelWriting() }
    try? FileManager.default.removeItem(at: url)
  }

  private func failure() -> VideoError {
    return .writer(writer.error?.localizedDescription ?? "The video could not be written")
  }
}
