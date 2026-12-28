package win.cardvisor.ocr

import android.os.SystemClock
import org.opencv.core.*
import org.opencv.imgproc.Imgproc
import org.opencv.video.Video
import org.opencv.calib3d.Calib3d
import kotlin.math.abs

// Six columns across the frame, eight rows spanning title, art, rules and footer.
// Keep only short-lived grayscale buffers in memory.
internal class FrameMemory {
  private val previous = ByteArray(252*352)
  private val current = ByteArray(previous.size)
  private var last = 0L
  var glare = false
  var artGlare = false
  var frameGlare = false
  var changed = false

  fun begin() { glare = false; artGlare = false; frameGlare = false; changed = false }
  fun close() { lastAligned?.release();lastAligned=null;previousView?.release();previousView=null;previous.fill(0); current.fill(0) }

  private var lastAligned:Mat? = null
  private var previousView:Mat? = null
  private var capturedAt=0L

  // Estimate the motion between raw views from widely distributed
  // features on the card, rejecting changes of card, background and exposure.
  fun stabilize(view:Mat,output:Mat):Boolean {
    val now=SystemClock.elapsedRealtime()
    val older=lastAligned
    lastAligned=null
    val old=previousView
    previousView=null
    val pool=mutableListOf<Mat>()
    fun <T:Mat> own(m:T):T { pool.add(m);return m }
    try {
      val w=view.cols()
      val h=view.rows()
      val bright=own(Mat())
      Imgproc.threshold(view,bright,226.0,255.0,Imgproc.THRESH_BINARY)
      val clipped=Core.countNonZero(bright)
      if(clipped<w*h/120 || clipped>w*h*.65) return false
      glare=clipped>w*h/20
      previousView=view.clone()
      val age=now-capturedAt
      capturedAt=now
      if(old==null || age>500 || old.size()!=view.size())return false
      val mask=own(Mat.zeros(h,w,CvType.CV_8U))
      val extent=minOf(w*.33,h*.21)
      Imgproc.rectangle(mask,Point(w*.5-extent,h*.5-extent*1.35),
        Point(w*.5+extent,h*.5+extent*1.35),Scalar(255.0),-1)
      val points=own(MatOfPoint())
      Imgproc.goodFeaturesToTrack(old,points,80,.015,extent*.11,mask)
      if(points.total()<16)return false
      val start=own(MatOfPoint2f(*points.toArray()))
      val end=own(MatOfPoint2f())
      val status=own(MatOfByte())
      val err=own(MatOfFloat())
      Video.calcOpticalFlowPyrLK(old,view,start,end,status,err,Size(17.0,17.0),2)
      val source=start.toArray()
      val target=end.toArray()
      val ok=status.toArray()
      val errors=err.toArray()
      val valid=source.indices.filter { ok[it].toInt()!=0 && errors[it]<17 }
      if(valid.size<14)return false
      val a=own(MatOfPoint2f(*valid.map { source[it] }.toTypedArray()))
      val b=own(MatOfPoint2f(*valid.map { target[it] }.toTypedArray()))
      val inliers=own(Mat())
      val motion=own(Calib3d.estimateAffinePartial2D(a,b,inliers,Calib3d.RANSAC,2.5,120L,.98,5L))
      if(motion.empty() || Core.countNonZero(inliers)<maxOf(12,valid.size*3/5))return false
      val coeff=DoubleArray(6)
      motion.get(0,0,coeff)
      if(coeff[0] !in .93..1.07 || abs(coeff[1])>.12 ||
         abs(coeff[2])>extent*.8 || abs(coeff[5])>extent*.8)return false
      val good=ByteArray(valid.size)
      inliers.get(0,0,good)
      val quadrants=valid.filterIndexed { k,_ -> good[k].toInt()!=0 }.map {
        (source[it].x>w*.5) to (source[it].y>h*.5)
      }.toSet()
      if(quadrants.size<3)return false
      val aligned=own(Mat())
      Imgproc.warpAffine(old,aligned,motion,view.size(),Imgproc.INTER_LINEAR,Core.BORDER_REPLICATE)
      // Only remove added light. Never let a bright reflection from a past frame bleed in.
      Core.min(view,aligned,output)
      // Carry one older aligned frame, never the running minimum. This bounds
      // the influence of a reflection to three captures and avoids ghost images.
      lastAligned=aligned.clone()
      if (older != null && age < 250) {
        Imgproc.warpAffine(older,aligned,motion,view.size(),Imgproc.INTER_LINEAR,Core.BORDER_REPLICATE)
        Core.min(output,aligned,output)
      }
      return true
    } finally { older?.release();old?.release();pool.forEach{it.release()} }
  }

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
    glare = glare || artGlare || frameGlare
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
