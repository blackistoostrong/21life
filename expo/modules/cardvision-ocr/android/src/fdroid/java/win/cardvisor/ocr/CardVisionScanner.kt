package win.cardvisor.ocr

import android.content.Context
import expo.modules.kotlin.Promise

object CardVisionScanner {
  const val available = false
  fun extract(context: Context?, path: String, promise: Promise) {
    promise.reject("OCR_UNAVAILABLE", "OCR is unavailable in this build", null)
  }
}
