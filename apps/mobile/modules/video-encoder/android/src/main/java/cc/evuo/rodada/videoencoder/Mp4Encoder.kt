package cc.evuo.rodada.videoencoder

import android.media.Image
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaCodecList
import android.media.MediaFormat
import android.media.MediaMuxer
import android.os.SystemClock
import java.io.File
import java.io.IOException
import java.nio.ByteBuffer
import java.nio.ByteOrder

internal class Mp4Encoder(
  private val file: File,
  private val width: Int,
  private val height: Int,
  private val fps: Int,
  bitRate: Int
) {
  private val frame = ByteBuffer.allocateDirect(width * height * 4).order(ByteOrder.LITTLE_ENDIAN)
  private val colors = FrameColors(width, height)
  private val output = MediaCodec.BufferInfo()
  private val codec = createCodec(bitRate)
  private val muxer = try {
    MediaMuxer(file.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
  } catch (error: IOException) {
    codec.release()
    throw error
  }
  private var track = -1
  private var frameCount = 0L

  fun push(pixels: ByteBuffer) {
    require(pixels.remaining() == frame.capacity()) {
      "Expected ${frame.capacity()} bytes and got ${pixels.remaining()}"
    }
    frame.clear()
    frame.put(pixels)
    frame.flip()
  }

  fun encode() {
    val index = nextInput()
    val size = codec.getInputBuffer(index)?.capacity() ?: throw IOException("No input buffer")
    val image = codec.getInputImage(index) ?: throw IOException("No input image")
    colors.write(
      frame.asIntBuffer(),
      planeOf(image, 0),
      planeOf(image, 1),
      planeOf(image, 2)
    )
    codec.queueInputBuffer(index, 0, size, timeOf(frameCount), 0)
    frameCount++
    drain(0)
  }

  fun finish() {
    codec.queueInputBuffer(
      nextInput(),
      0,
      0,
      timeOf(frameCount),
      MediaCodec.BUFFER_FLAG_END_OF_STREAM
    )
    val deadline = SystemClock.elapsedRealtime() + STALL_MS
    while (!drain(WAIT_US)) checkStall(deadline)
    codec.stop()
    muxer.stop()
    codec.release()
    muxer.release()
  }

  fun cancel() {
    runCatching { codec.release() }
    runCatching { muxer.release() }
    file.delete()
  }

  private fun timeOf(index: Long) = index * 1_000_000L / fps

  private fun nextInput(): Int {
    val deadline = SystemClock.elapsedRealtime() + STALL_MS
    while (true) {
      val index = codec.dequeueInputBuffer(WAIT_US)
      if (index >= 0) return index
      drain(0)
      checkStall(deadline)
    }
  }

  private fun checkStall(deadline: Long) {
    if (SystemClock.elapsedRealtime() > deadline) throw IOException("The encoder stopped answering")
  }

  private fun drain(waitUs: Long): Boolean {
    while (true) {
      val index = codec.dequeueOutputBuffer(output, waitUs)
      if (index == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
        track = muxer.addTrack(codec.outputFormat)
        muxer.start()
        continue
      }
      if (index == MediaCodec.INFO_TRY_AGAIN_LATER) return false
      if (index < 0) continue
      val isConfig = output.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG != 0
      val data = codec.getOutputBuffer(index)
      if (data != null && output.size > 0 && !isConfig) {
        data.position(output.offset)
        data.limit(output.offset + output.size)
        muxer.writeSampleData(track, data, output)
      }
      codec.releaseOutputBuffer(index, false)
      if (output.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) return true
    }
  }

  private fun createCodec(bitRate: Int): MediaCodec {
    val format = MediaFormat.createVideoFormat(MediaFormat.MIMETYPE_VIDEO_AVC, width, height).apply {
      setInteger(
        MediaFormat.KEY_COLOR_FORMAT,
        MediaCodecInfo.CodecCapabilities.COLOR_FormatYUV420Flexible
      )
      setInteger(MediaFormat.KEY_BIT_RATE, bitRate)
      setInteger(MediaFormat.KEY_FRAME_RATE, fps)
      setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1)
      setInteger(MediaFormat.KEY_COLOR_STANDARD, MediaFormat.COLOR_STANDARD_BT709)
      setInteger(MediaFormat.KEY_COLOR_RANGE, MediaFormat.COLOR_RANGE_LIMITED)
      setInteger(MediaFormat.KEY_COLOR_TRANSFER, MediaFormat.COLOR_TRANSFER_SDR_VIDEO)
    }
    val name = MediaCodecList(MediaCodecList.REGULAR_CODECS).findEncoderForFormat(format)
    val created = if (name == null) {
      MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_VIDEO_AVC)
    } else {
      MediaCodec.createByCodecName(name)
    }
    try {
      created.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
      created.start()
    } catch (error: Exception) {
      created.release()
      throw error
    }
    return created
  }

  private fun planeOf(image: Image, index: Int): YuvPlane {
    val plane = image.planes[index]
    return YuvPlane(plane.buffer, plane.rowStride, plane.pixelStride)
  }

  private companion object {
    const val WAIT_US = 10_000L
    const val STALL_MS = 10_000L
  }
}
