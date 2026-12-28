package win.cardvisor.ocr

import android.content.Context
import expo.modules.kotlin.Promise

object CardVisionScanner {
  const val available = false
  fun prepare(context:Context) = Unit
  fun scan(activity: android.app.Activity?, italian: Boolean, inGame: Boolean, promise: Promise) {
    promise.reject("OCR_UNAVAILABLE", "Camera is unavailable in this build", null)
  }
}
