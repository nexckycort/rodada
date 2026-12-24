package cc.evuo.rodada.videoencoder

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.ExifInterface
import java.io.File
import java.io.IOException

internal fun shrinkPhoto(source: File, target: File, maxPx: Int) {
  val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
  BitmapFactory.decodeFile(source.path, bounds)
  val longest = maxOf(bounds.outWidth, bounds.outHeight)
  if (longest <= 0) throw IOException("Unreadable photo")
  val options = BitmapFactory.Options().apply {
    inSampleSize = Integer.highestOneBit(maxOf(1, longest / maxPx))
  }
  val decoded = BitmapFactory.decodeFile(source.path, options) ?: throw IOException("Unreadable photo")
  val upright = turnUpright(decoded, source)
  target.outputStream().use { upright.compress(Bitmap.CompressFormat.JPEG, 85, it) }
  upright.recycle()
}

private fun turnUpright(bitmap: Bitmap, source: File): Bitmap {
  val orientation = ExifInterface(source.path)
    .getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
  val degrees = when (orientation) {
    ExifInterface.ORIENTATION_ROTATE_90 -> 90f
    ExifInterface.ORIENTATION_ROTATE_180 -> 180f
    ExifInterface.ORIENTATION_ROTATE_270 -> 270f
    else -> return bitmap
  }
  val matrix = Matrix().apply { postRotate(degrees) }
  val turned = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
  bitmap.recycle()
  return turned
}
