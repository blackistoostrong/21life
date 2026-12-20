// Adapted from CardVisor and Expo Text Extractor (MIT), Petr Chalupa.
package win.cardvisor.ocr

import android.content.Context
import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import java.io.File

object CardVisionScanner {
  const val available = true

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
