package cc.evuo.rodada.videoencoder

import android.content.ContentResolver
import android.content.ContentValues
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.annotation.RequiresApi
import java.io.File
import java.io.IOException

@RequiresApi(Build.VERSION_CODES.Q)
internal fun saveVideo(resolver: ContentResolver, source: File, name: String) {
  val details = ContentValues().apply {
    put(MediaStore.Video.Media.DISPLAY_NAME, name)
    put(MediaStore.Video.Media.MIME_TYPE, "video/mp4")
    put(MediaStore.Video.Media.RELATIVE_PATH, "${Environment.DIRECTORY_MOVIES}/Rodada")
    put(MediaStore.Video.Media.IS_PENDING, 1)
  }
  val collection = MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
  val saved = resolver.insert(collection, details) ?: throw IOException("The gallery did not answer")
  try {
    val output = resolver.openOutputStream(saved) ?: throw IOException("The gallery did not answer")
    output.use { target -> source.inputStream().use { it.copyTo(target) } }
    val visible = ContentValues().apply { put(MediaStore.Video.Media.IS_PENDING, 0) }
    resolver.update(saved, visible, null, null)
  } catch (error: IOException) {
    resolver.delete(saved, null, null)
    throw error
  }
}
