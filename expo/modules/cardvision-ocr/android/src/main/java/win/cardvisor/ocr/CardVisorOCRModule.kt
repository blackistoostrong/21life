package win.cardvisor.ocr

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class CardVisorOCRModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("CardVisorOCR")
    if (CardVisionScanner.available) {
      AsyncFunction("prepare") {
        appContext.reactContext?.let { CardVisionScanner.prepare(it) }
        Unit
      }
      AsyncFunction("scanLive") { italian: Boolean, inGame: Boolean, promise: expo.modules.kotlin.Promise ->
        CardVisionScanner.scan(appContext.currentActivity, italian, inGame, promise)
      }
    }
  }
}
