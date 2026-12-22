package win.cardvisor.ocr

import android.graphics.Bitmap
import org.opencv.android.OpenCVLoader
import org.opencv.android.Utils
import org.opencv.core.*
import org.opencv.imgproc.Imgproc
import kotlin.math.*

internal object Vision {
  private val loaded by lazy { OpenCVLoader.initLocal() }
  // Upright, portrait cards. Use the largest plausible convex quadrilateral.
  fun detect(bitmap: Bitmap): Map<String,Any>? {
    if (!loaded) return null
    val pool = mutableListOf<Mat>()
    fun <T:Mat> own(m:T):T { pool.add(m); return m }
    val contours = ArrayList<MatOfPoint>()
    try {
      val src = own(Mat())
      Utils.bitmapToMat(bitmap,src)
      val small = own(Mat())
      val scale = min(1.0,720.0/src.rows())
      Imgproc.resize(src,small,Size(),scale,scale,Imgproc.INTER_AREA)
      val gray = own(Mat())
      Imgproc.cvtColor(small,gray,Imgproc.COLOR_RGBA2GRAY)
      val edge = own(Mat())
      Imgproc.GaussianBlur(gray,edge,Size(5.0,5.0),0.0)
      Imgproc.Canny(edge,edge,35.0,100.0)
      Imgproc.morphologyEx(edge,edge,Imgproc.MORPH_CLOSE,own(Imgproc.getStructuringElement(Imgproc.MORPH_RECT,Size(5.0,5.0))))
      val area = gray.total().toDouble()
      val curve = own(MatOfPoint2f())
      val quad = own(MatOfPoint2f())
      var best = area * .20
      var corners: List<Point>? = null
      fun dist(a:Point,b:Point) = hypot(a.x-b.x,a.y-b.y)
      // A reflection crossing the border can split its contour. Only retry
      // when the first pass found no card, retaining the same geometry checks.
      for (pass in 0..1) {
        if (pass == 1) {
          contours.forEach { it.release() }
          contours.clear()
          Imgproc.morphologyEx(edge,edge,Imgproc.MORPH_CLOSE,own(Imgproc.getStructuringElement(Imgproc.MORPH_RECT,Size(13.0,13.0))))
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
      val q = corners ?: return null
      val width = 756
      val height = width*88/63
      val from = own(MatOfPoint2f(*q.map { Point(it.x/scale,it.y/scale) }.toTypedArray()))
      val x = width-1.0; val y = height-1.0
      val to = own(MatOfPoint2f(Point(),Point(x,0.0),Point(x,y),Point(0.0,y)))
      val dst = own(Mat())
      Imgproc.warpPerspective(src,dst,own(Imgproc.getPerspectiveTransform(from,to)),Size(width.toDouble(),height.toDouble()))
      val title = own(dst.submat(32, 132, 38, 676))
      val reduced = own(Mat())
      Imgproc.resize(dst,reduced,Size(252.0,352.0),0.0,0.0,Imgproc.INTER_AREA)
      Imgproc.cvtColor(reduced,gray,Imgproc.COLOR_RGBA2GRAY)
      val lap = own(Mat())
      Imgproc.Laplacian(gray,lap,CvType.CV_32F)
      val sd = own(MatOfDouble())
      Core.meanStdDev(lap,own(MatOfDouble()),sd)
      if (sd.toArray()[0] < 7) return null
      Imgproc.threshold(gray,edge,249.0,255.0,Imgproc.THRESH_BINARY)
      val art = own(edge.submat(48,194,18,234))
      if (Core.countNonZero(art) > art.total() * .24) return null
      val hits = Fingerprints.live(gray)
      val first = hits.firstOrNull()
      if (first != null) {
        val cost = first["cost"] as Int
        val rival = hits.firstOrNull { it["name"] != first["name"] }?.get("cost") as? Int ?: 57
        if (cost <= 36 && rival-cost >= 6) {
          val footer = own(dst.submat(height-110,height-6,10,366))
          val enlarged = own(Mat())
          Imgproc.resize(footer,enlarged,Size(),2.0,2.0,Imgproc.INTER_CUBIC)
          val out = Bitmap.createBitmap(enlarged.cols(),enlarged.rows(),Bitmap.Config.ARGB_8888)
          Utils.matToBitmap(enlarged,out)
          return mapOf("name" to first.getValue("name"), "footer" to out,
            "prints" to hits.filter { it["name"] == first["name"] })
        }
      }
      val out = Bitmap.createBitmap(title.cols(), title.rows(), Bitmap.Config.ARGB_8888)
      Utils.matToBitmap(title,out)
      return mapOf("title" to out)
    } finally { contours.forEach { it.release() }; pool.forEach { it.release() } }
  }
}
