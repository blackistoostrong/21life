// Adapted from CardVisor and Expo Text Extractor (MIT), Petr Chalupa.
package win.cardvisor.ocr

import android.app.Activity
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.FileProvider
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import android.content.Context
import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import java.io.File

object CardVisionScanner {
  const val available = true

  // React can keep its module instance when Android replaces the Activity (e.g. font scale).
  // Bind each capture to the current Activity and release the launcher on every exit.
  fun capture(activity: Activity?, promise: Promise) {
    val host = activity as? ComponentActivity
    if (host == null) {
      promise.reject("CAMERA_UNAVAILABLE", "No active camera host", null)
      return
    }
    host.runOnUiThread {
      if (host.isFinishing || host.isDestroyed) {
        promise.resolve(null)
        return@runOnUiThread
      }
      var photo: File? = null
      var launcher: ActivityResultLauncher<Uri>? = null
      val observer = object : DefaultLifecycleObserver {
        override fun onDestroy(owner: LifecycleOwner) {
          owner.lifecycle.removeObserver(this)
          launcher?.unregister()
          photo?.delete()
          promise.resolve(null)
        }
      }
      try {
        val folder = File(host.cacheDir, "cardvision").apply { mkdirs() }
        folder.listFiles()?.filter { it.name.startsWith("scan-") && it.lastModified() < System.currentTimeMillis() - 3600000L }
          ?.forEach { it.delete() }
        val output = File.createTempFile("scan-", ".jpg", folder)
        photo = output
        // Use the existing Expo ImagePicker provider, scoped to this APK's cache.
        val uri = FileProvider.getUriForFile(host, host.packageName + ".ImagePickerFileProvider", output)
        host.lifecycle.addObserver(observer)
        launcher = host.activityResultRegistry.register("cardvision-" + output.name, ActivityResultContracts.TakePicture()) { success ->
          host.lifecycle.removeObserver(observer)
          launcher?.unregister()
          if (success && output.length() > 0) {
            promise.resolve(Uri.fromFile(output).toString())
          } else {
            output.delete()
            promise.resolve(null)
          }
        }
        launcher?.launch(uri)
      } catch (error: Exception) {
        host.lifecycle.removeObserver(observer)
        launcher?.unregister()
        photo?.delete()
        promise.reject("CAMERA_UNAVAILABLE", "Cannot start camera", error)
      }
    }
  }

  fun extract(context: Context?, path: String, promise: Promise) {
      try {
        requireNotNull(context) { "No React context" }
        val uri = if (path.startsWith("content://") || path.startsWith("file://")) Uri.parse(path) else Uri.fromFile(File(path))
        val image = InputImage.fromFilePath(context, uri)
        val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
        recognizer.process(image)
          .addOnSuccessListener { text ->
            // Stable reading order helps distinguish title from collector information.
            val blocks = text.textBlocks.sortedBy { it.boundingBox?.top ?: 0 }
            val footer=blocks.flatMap { it.lines }.filter { (it.boundingBox?.centerY() ?: 0) > image.height*0.86 }
            promise.resolve(mapOf("blocks" to blocks.map { it.text },"footer" to footer.map { it.text }))
          }
          .addOnFailureListener { error -> promise.reject("OCR_FAILED", error.message, error) }
          .addOnCompleteListener { recognizer.close() }
      } catch (error: Exception) {
        promise.reject("OCR_FAILED", error.message, error)
      }
  }
}
