package cc.evuo.rodada.videoencoder

import java.nio.ByteBuffer
import java.nio.IntBuffer

internal class YuvPlane(
  val buffer: ByteBuffer,
  val rowStride: Int,
  val pixelStride: Int
)

internal class FrameColors(private val width: Int, private val height: Int) {
  private val top = IntArray(width)
  private val bottom = IntArray(width)
  private val luma = ByteArray(width)

  fun write(frame: IntBuffer, y: YuvPlane, u: YuvPlane, v: YuvPlane) {
    for (row in 0 until height step 2) {
      frame.position(row * width)
      frame.get(top)
      frame.get(bottom)
      writeLuma(top, y, row)
      writeLuma(bottom, y, row + 1)
      writeChroma(u, v, row / 2)
    }
  }

  private fun writeLuma(pixels: IntArray, plane: YuvPlane, row: Int) {
    for (x in 0 until width) {
      val color = pixels[x]
      val r = (color shr 16) and 0xff
      val g = (color shr 8) and 0xff
      val b = color and 0xff
      luma[x] = (((47 * r + 157 * g + 16 * b + 128) shr 8) + 16).toByte()
    }
    plane.buffer.position(row * plane.rowStride)
    plane.buffer.put(luma)
  }

  private fun writeChroma(u: YuvPlane, v: YuvPlane, row: Int) {
    val uStart = row * u.rowStride
    val vStart = row * v.rowStride
    for (x in 0 until width / 2) {
      val a = top[x * 2]
      val b = top[x * 2 + 1]
      val c = bottom[x * 2]
      val d = bottom[x * 2 + 1]
      val red = channel(a, 16) + channel(b, 16) + channel(c, 16) + channel(d, 16)
      val green = channel(a, 8) + channel(b, 8) + channel(c, 8) + channel(d, 8)
      val blue = channel(a, 0) + channel(b, 0) + channel(c, 0) + channel(d, 0)
      val cb = ((-26 * red - 86 * green + 112 * blue + 512) shr 10) + 128
      val cr = ((112 * red - 102 * green - 10 * blue + 512) shr 10) + 128
      u.buffer.put(uStart + x * u.pixelStride, cb.toByte())
      v.buffer.put(vStart + x * v.pixelStride, cr.toByte())
    }
  }

  private fun channel(color: Int, shift: Int) = (color shr shift) and 0xff
}
