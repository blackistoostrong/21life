package win.cardvisor.ocr

import android.os.SystemClock
import org.opencv.core.Mat
import kotlin.math.abs

// Six columns across the frame, eight rows spanning title, art, rules and footer.
// Keep one aligned grayscale sample in RAM; never retain camera frames on disk.
internal class FrameMemory {
  private val previous = ByteArray(252*352)
  private val current = ByteArray(previous.size)
  private var last = 0L
  var glare = false
  var artGlare = false
  var frameGlare = false
  var changed = false

  fun begin() { glare = false; artGlare = false; frameGlare = false; changed = false }
  fun close() { previous.fill(0); current.fill(0) }

  fun inspect(gray:Mat):Boolean {
    gray.get(0,0,current)
    val now = SystemClock.elapsedRealtime()
    val eligible = last != 0L && now-last < 520
    val diff = IntArray(48)
    val count = IntArray(48)
    var bright = 0
    var artBright = 0
    for (y in 0 until 352 step 2) for (x in 0 until 252 step 2) {
      val i = y*252+x
      val a = current[i].toInt() and 255
      val b = previous[i].toInt() and 255
      if (a >= 244) { bright++; if (x in 22..229 && y in 38..196) artBright++ }
      if (eligible && a < 240 && b < 240) {
        val tile = y/44*6+x/42
        diff[tile] += abs(a-b)
        count[tile]++
      }
    }
    artGlare = artBright > 570
    frameGlare = bright-artBright > 960
    glare = artGlare || frameGlare
    val stable = count.indices.count { count[it] >= 180 && diff[it] < count[it]*19 }
    val artStable = (7..28).count { it%6 in 1..4 && count[it] >= 180 && diff[it] < count[it]*19 }
    changed = !eligible || stable < 26 || artStable < 8
    last = now
    if (changed || !glare) { current.copyInto(previous); return false }
    var fixed = 0
    for (i in current.indices) {
      val a = current[i].toInt() and 255
      val b = previous[i].toInt() and 255
      if (a >= 240 && b < 220) { current[i] = previous[i]; fixed++ }
    }
    // Never propagate repaired pixels across a chain of unrelated frames.
    gray.get(0,0,previous)
    if (fixed < 150) return false
    gray.put(0,0,current)
    return true
  }
}
