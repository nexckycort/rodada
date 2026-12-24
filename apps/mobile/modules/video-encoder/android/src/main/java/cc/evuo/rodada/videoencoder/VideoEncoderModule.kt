package cc.evuo.rodada.videoencoder

import android.net.Uri
import android.os.Build
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.typedarray.Uint8Array
import java.io.File
import java.util.concurrent.Executors
import kotlinx.coroutines.asCoroutineDispatcher
import kotlinx.coroutines.withContext

internal class VideoOptions : Record {
  @Field val uri: String = ""

  @Field val width: Int = 0

  @Field val height: Int = 0

  @Field val fps: Int = 30

  @Field val bitRate: Int = 0
}

class VideoEncoderModule : Module() {
  private val worker = Executors.newSingleThreadExecutor().asCoroutineDispatcher()

  @Volatile private var encoder: Mp4Encoder? = null

  override fun definition() = ModuleDefinition {
    Name("RodadaVideoEncoder")

    Constant("canSaveToGallery") { Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q }

    AsyncFunction("start") Coroutine { options: VideoOptions ->
      withContext(worker) {
        discard()
        encoder = Mp4Encoder(
          fileOf(options.uri),
          options.width,
          options.height,
          options.fps,
          options.bitRate
        )
      }
    }

    Function("pushFrame") { bgra: Uint8Array ->
      current().push(bgra.toDirectBuffer())
    }

    AsyncFunction("encodeFrame") Coroutine { ->
      withContext(worker) { current().encode() }
    }

    AsyncFunction("finish") Coroutine { ->
      withContext(worker) {
        current().finish()
        encoder = null
      }
    }

    AsyncFunction("cancel") Coroutine { ->
      withContext(worker) { discard() }
    }

    AsyncFunction("shrinkPhoto") Coroutine { uri: String, outputUri: String, maxPx: Int ->
      withContext(worker) { shrinkPhoto(fileOf(uri), fileOf(outputUri), maxPx) }
    }

    AsyncFunction("saveToGallery") Coroutine { uri: String, name: String ->
      withContext(worker) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) error("Saving needs Android 10")
        val context = appContext.reactContext ?: error("The app is closing")
        saveVideo(context.contentResolver, fileOf(uri), name)
      }
    }

    OnDestroy {
      worker.executor.execute { discard() }
      worker.close()
    }
  }

  private fun current() = checkNotNull(encoder) { "There is no video in progress" }

  private fun discard() {
    encoder?.cancel()
    encoder = null
  }

  private fun fileOf(uri: String) = File(Uri.parse(uri).path ?: uri)
}
