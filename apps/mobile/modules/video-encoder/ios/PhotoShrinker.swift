import Foundation
import ImageIO
import UniformTypeIdentifiers

func shrinkPhoto(source: URL, target: URL, maxPx: Int) throws {
  let options: [CFString: Any] = [
    kCGImageSourceCreateThumbnailFromImageAlways: true,
    kCGImageSourceCreateThumbnailWithTransform: true,
    kCGImageSourceThumbnailMaxPixelSize: maxPx
  ]
  guard
    let photo = CGImageSourceCreateWithURL(source as CFURL, nil),
    let small = CGImageSourceCreateThumbnailAtIndex(photo, 0, options as CFDictionary),
    let output = CGImageDestinationCreateWithURL(
      target as CFURL, UTType.jpeg.identifier as CFString, 1, nil)
  else { throw VideoError.unreadablePhoto }
  CGImageDestinationAddImage(
    output, small, [kCGImageDestinationLossyCompressionQuality: 0.85] as CFDictionary)
  guard CGImageDestinationFinalize(output) else { throw VideoError.unreadablePhoto }
}
