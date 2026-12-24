import ExpoModulesCore

struct VideoOptions: Record {
  @Field var uri: URL?
  @Field var width: Int = 0
  @Field var height: Int = 0
  @Field var fps: Int = 30
  @Field var bitRate: Int = 0
}

public class VideoEncoderModule: Module {
  private let queue = DispatchQueue(label: "cc.evuo.rodada.video-encoder", qos: .userInitiated)
  private var writer: Mp4Writer?

  public func definition() -> ModuleDefinition {
    Name("RodadaVideoEncoder")

    Constant("canSaveToGallery") { false }

    AsyncFunction("start") { (options: VideoOptions) in
      self.discard()
      guard let url = options.uri else { throw VideoError.noVideo }
      self.writer = try Mp4Writer(
        url: url,
        width: options.width,
        height: options.height,
        fps: options.fps,
        bitRate: options.bitRate
      )
    }
    .runOnQueue(queue)

    Function("pushFrame") { (bgra: Uint8Array) in
      try self.current().push(UnsafeRawPointer(bgra.rawPointer), byteLength: bgra.byteLength)
    }

    AsyncFunction("encodeFrame") {
      try self.current().encode()
    }
    .runOnQueue(queue)

    AsyncFunction("finish") {
      try self.current().finish()
      self.writer = nil
    }
    .runOnQueue(queue)

    AsyncFunction("cancel") {
      self.discard()
    }
    .runOnQueue(queue)

    AsyncFunction("shrinkPhoto") { (uri: URL, outputUri: URL, maxPx: Int) in
      try shrinkPhoto(source: uri, target: outputUri, maxPx: maxPx)
    }
    .runOnQueue(queue)

    OnDestroy {
      self.discard()
    }
  }

  private func current() throws -> Mp4Writer {
    guard let writer else { throw VideoError.noVideo }
    return writer
  }

  private func discard() {
    writer?.cancel()
    writer = nil
  }
}
