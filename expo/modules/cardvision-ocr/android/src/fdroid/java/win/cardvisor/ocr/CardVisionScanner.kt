package win.cardvisor.ocr

import android.content.Context
import expo.modules.kotlin.Promise

object CardVisionScanner {
  const val available = false
  fun capture(activity: android.app.Activity?, promise: Promise) {
    promise.reject("OCR_UNAVAILABLE", "Camera is unavailable in this build", null)
  }
  fun extract(context: Context?, path: String, promise: Promise) {
    promise.reject("OCR_UNAVAILABLE", "OCR is unavailable in this build", null)
  }
}
