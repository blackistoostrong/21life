package win.cardvisor.ocr

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class CardVisorOCRModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("CardVisorOCR")
    if (CardVisionScanner.available) {
      AsyncFunction("capturePhoto") { promise: expo.modules.kotlin.Promise ->
        CardVisionScanner.capture(appContext.currentActivity, promise)
      }
      AsyncFunction("extractTextFromImage") { path: String, promise: expo.modules.kotlin.Promise ->
        CardVisionScanner.extract(appContext.reactContext, path, promise)
      }
    }
  }
}
