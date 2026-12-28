package win.cardvisor.ocr

import androidx.camera.core.ImageProxy
import android.graphics.Bitmap
import org.opencv.android.OpenCVLoader
import org.opencv.android.Utils
import org.opencv.core.*
import org.opencv.imgproc.Imgproc
import kotlin.math.*

internal object Vision {
  private val loaded by lazy { OpenCVLoader.initLocal() }
  // Upright, portrait cards. Use the largest plausible convex quadrilateral.
  fun detect(image:ImageProxy, memory:FrameMemory, inGame:Boolean): Map<String,Any?>? {
    memory.begin()
    if (!loaded) return null
    val pool = mutableListOf<Mat>()
    fun <T:Mat> own(m:T):T { pool.add(m); return m }
    val contours = ArrayList<MatOfPoint>()
    try {
      // CameraX YUV_420_888 luma is contiguous per row, with possible row padding.
      val plane = image.planes[0]
      val buffer = plane.buffer
      val rect = image.cropRect
      if (plane.pixelStride != 1 || rect.isEmpty) return null
      val y = if (buffer.isDirect) {
        own(Mat(image.height,image.width,CvType.CV_8UC1,buffer.slice(),plane.rowStride.toLong()))
      } else {
        val copy = own(Mat(image.height,image.width,CvType.CV_8UC1))
        val row = ByteArray(image.width)
        val start = buffer.position()
        for (i in 0 until image.height) {
          buffer.position(start+i*plane.rowStride)
          buffer.get(row)
          copy.put(i,0,row)
        }
        copy
      }
      val crop = own(y.submat(rect.top,rect.bottom,rect.left,rect.right))
      val src = if (image.imageInfo.rotationDegrees == 0) crop else own(Mat()).also {
        Core.rotate(crop,it,when(image.imageInfo.rotationDegrees){
          90 -> Core.ROTATE_90_CLOCKWISE
          180 -> Core.ROTATE_180
          else -> Core.ROTATE_90_COUNTERCLOCKWISE
        })
      }
      val small = own(Mat())
      val scale = min(1.0,720.0/src.rows())
      Imgproc.resize(src,small,Size(),scale,scale,Imgproc.INTER_AREA)
      val stable=own(Mat())
      val gray = if (memory.stabilize(small,stable)) stable else small
      val edge = own(Mat())
      val blurred = own(Mat())
      Imgproc.GaussianBlur(gray,blurred,Size(5.0,5.0),0.0)
      Imgproc.Canny(blurred,edge,35.0,100.0)
      Imgproc.morphologyEx(edge,edge,Imgproc.MORPH_CLOSE,own(Imgproc.getStructuringElement(Imgproc.MORPH_RECT,Size(5.0,5.0))))
      val area = gray.total().toDouble()
      val curve = own(MatOfPoint2f())
      val quad = own(MatOfPoint2f())
      var best = area * .20
      var corners: List<Point>? = null
      fun dist(a:Point,b:Point) = hypot(a.x-b.x,a.y-b.y)
      // A reflection crossing the border can split its contour. Only retry
      // when the first pass found no card, retaining the same geometry checks.
      for (pass in 0..2) {
        if (pass > 0) {
          contours.forEach { it.release() }
          contours.clear()
          if (pass == 2) {
            // Recover faint edges of dark frames and clear sleeves on a black mat.
            Imgproc.Canny(blurred,edge,12.0,38.0)
          }
          val k = if (pass == 1) 13.0 else 7.0
          Imgproc.morphologyEx(edge,edge,Imgproc.MORPH_CLOSE,
            own(Imgproc.getStructuringElement(Imgproc.MORPH_RECT,Size(k,k))))
        }
        Imgproc.findContours(edge,contours,own(Mat()),Imgproc.RETR_LIST,Imgproc.CHAIN_APPROX_SIMPLE)
        for (c in contours) {
          val size = Imgproc.contourArea(c)
          if (size <= best || size > .97*area) continue
          c.convertTo(curve,CvType.CV_32F)
          Imgproc.approxPolyDP(curve,quad,.025*Imgproc.arcLength(curve,true),true)
          if (quad.total()!=4L) continue
          val p = quad.toList().sortedBy { it.y }
          val q = p.take(2).sortedBy { it.x } + p.takeLast(2).sortedByDescending { it.x }
          if (!Imgproc.isContourConvex(own(MatOfPoint(*q.toTypedArray())))) continue
          val w = dist(q[0],q[1]); val w2 = dist(q[3],q[2])
          val h = dist(q[0],q[3]); val h2 = dist(q[1],q[2])
          if ((w+w2)/(h+h2) !in 0.57..0.86 || w/w2 !in 0.65..1.55 || h/h2 !in 0.65..1.55) continue
          corners = q
          best = size
        }
        if (corners != null) break
      }
      // Without a closed outline only accept a distinctive catalogue match
      // aligned with the visible guide. Never run title OCR on the background.
      val guide = run {
        val w = min(gray.cols() * .82, gray.rows() * .52)
        val h = w * 88 / 63
        val l = (gray.cols()-w)/2
        val t = (gray.rows()-h)/2
        listOf(Point(l,t),Point(l+w,t),Point(l+w,t+h),Point(l,t+h))
      }
      val from = own(MatOfPoint2f())
      val reducedFrom = own(MatOfPoint2f())
      // Work in canonical card coordinates. Warp only the requested OCR strip
      // at full resolution, keeping the image lookup much smaller.
      fun warp(output:Mat, factor:Double, left:Int, top:Int, w:Int, h:Int, zoom:Double) {
        val dx = (factor-1)*378
        val dy = (factor-1)*528
        fun target(x:Double,y:Double) = Point(
          ((x+dx)/factor-left)*zoom, ((y+dy)/factor-top)*zoom)
        val to = own(MatOfPoint2f(target(0.0,0.0),target(755.0,0.0),
          target(755.0,1055.0),target(0.0,1055.0)))
        val useStable=gray === stable && zoom<1.0
        Imgproc.warpPerspective(if (useStable) stable else src,output,own(Imgproc.getPerspectiveTransform(if(useStable) reducedFrom else from,to)),
          Size(w*zoom,h*zoom))
      }
      fun strip(factor:Double, footer:Boolean):Bitmap {
        val region = own(Mat())
        if (footer) warp(region,factor,10,946,356,104,2.0)
        else warp(region,factor,38,32,638,100,1.0)
        return Bitmap.createBitmap(region.cols(),region.rows(),Bitmap.Config.ARGB_8888)
          .also { Utils.matToBitmap(region,it) }
      }
      val sample = own(Mat())
      val clean = own(Mat())
      val reduced = own(Mat())
      val lap = own(Mat())
      val sd = own(MatOfDouble())
      val mean = own(MatOfDouble())
      // Retry inside a sleeve, then outside a visible inner frame. Stop at
      // the first unambiguous hit and use that same crop for edition OCR.
      var outline = corners
      for (attempt in 0..1) {
        if (attempt == 1 && corners == null) break
        val detected = if (attempt == 0 && corners != null) corners else BorderLines.find(blurred)
        if (attempt == 1 && detected == null) break
        if (outline == null) outline = detected
        val q = detected ?: guide
        reducedFrom.fromList(q)
        from.fromList(q.map { Point(it.x/scale,it.y/scale) })
        val factors = if (detected == null) doubleArrayOf(1.0,.94,1.06)
          else doubleArrayOf(1.0,.955,1.075,.91)
        for (factor in factors) {
          warp(sample,factor,0,0,756,1056,2.0/3)
          Imgproc.resize(sample,reduced,Size(252.0,352.0),0.0,0.0,Imgproc.INTER_AREA)
          val normalized = reduced
          if (factor == 1.0) {
            Imgproc.Laplacian(normalized,lap,CvType.CV_32F)
            Core.meanStdDev(lap,mean,sd)
            if (sd.toArray()[0] < 7) break
          }
          val original = if (factor == 1.0) own(normalized.clone()) else normalized
          val restored = factor == 1.0 && attempt == 0 && memory.inspect(normalized)
          var hits = Fingerprints.live(original,memory.artGlare,memory.frameGlare)
          if (restored) {
            val repaired = Fingerprints.live(normalized)
            if (repaired.isNotEmpty() && (hits.isEmpty() ||
                (repaired.first()["cost"] as Int) < (hits.first()["cost"] as Int))) hits = repaired
          }
          var corrected = false
          if ((hits.isEmpty() || (hits.first()["cost"] as Int)>32) && Highlight.reduce(original,clean)) {
            val adjusted = Fingerprints.live(clean)
            if (adjusted.isNotEmpty() && (hits.isEmpty() ||
                (adjusted.first()["cost"] as Int)<(hits.first()["cost"] as Int))) {
              hits=adjusted
              corrected=true
            }
          }
          val first = hits.firstOrNull() ?: continue
          val cost = first["cost"] as Int
          val rival = hits.firstOrNull { it["name"] != first["name"] }?.get("cost") as? Int ?: 57
          val primary = detected != null && factor == 1.0
          val limit = if (primary || corrected) 38 else 34
          val requiredGap = when {
            cost >= 32 -> 14
            cost >= 26 -> 10
            primary -> 6
            else -> 8
          }
          if (cost <= limit && rival-cost >= requiredGap) {
            return mapOf("name" to first.getValue("name"), "footer" to if (inGame) null else strip(factor,true),
              "prints" to hits.filter { it["name"] == first["name"] })
          }
        }
      }
      if (outline == null || sd.empty() || sd.toArray()[0] < 7) return null
      from.fromList(outline.map { Point(it.x/scale,it.y/scale) })
      return mapOf("title" to strip(1.0,false))
    } finally { contours.forEach { it.release() }; pool.forEach { it.release() } }
  }
}
