package win.cardvisor.ocr

import org.opencv.core.*
import org.opencv.imgproc.Imgproc
import kotlin.math.*

// Fit the dominant highlight, using its principal axes to distinguish
// a streak across a sleeve from a bounded spot. Only used for a second lookup.
internal object Highlight {
  fun reduce(gray: Mat, output:Mat):Boolean {
    val small=Mat()
    val binary=Mat()
    val hulls=ArrayList<MatOfPoint>()
    val hierarchy=Mat()
    val kernel=Imgproc.getStructuringElement(Imgproc.MORPH_ELLIPSE,Size(5.0,5.0))
    try {
      Imgproc.resize(gray,small,Size(126.0,176.0),0.0,0.0,Imgproc.INTER_AREA)
      val peak=Core.minMaxLoc(small).maxVal
      if (peak < 226) return false
      Imgproc.threshold(small,binary,peak-15,255.0,Imgproc.THRESH_BINARY)
      Imgproc.morphologyEx(binary,binary,Imgproc.MORPH_CLOSE,kernel)
      Imgproc.findContours(binary,hulls,hierarchy,Imgproc.RETR_EXTERNAL,Imgproc.CHAIN_APPROX_SIMPLE)
      val blob=hulls.maxByOrNull { Imgproc.contourArea(it) } ?: return false
      val m=Imgproc.moments(blob)
      if (m.m00 !in 185.0..7400.0) return false
      val x0=m.m10/m.m00
      val y0=m.m01/m.m00
      val angle=.5*atan2(2*m.mu11,m.mu20-m.mu02)
      val c=cos(angle)
      val s=sin(angle)
      val sum=(m.mu20+m.mu02)/m.m00
      val delta=hypot(m.mu20-m.mu02,2*m.mu11)/m.m00
      val major=(sum+delta)*1.5
      val minor=(sum-delta)*1.5
      if (minor<4) return false
      val stripe=major>9*minor
      val k=if(stripe) 1.24 else 2.45
      val strength=if(stripe) 158.0 else 123.0
      val pixels=ByteArray(126*176)
      small.get(0,0,pixels)
      for (y in 0 until 176) for (x in 0 until 126) {
        val dx=x-x0; val dy=y-y0
        val u=dx*c+dy*s
        val v=dy*c-dx*s
        val r=(v*v/minor + if(stripe) 0.0 else u*u/major)/k
        if (r>4.5) continue
        val i=y*126+x
        pixels[i]=((pixels[i].toInt() and 255)-strength*exp(-r)).roundToInt().coerceAtLeast(0).toByte()
      }
      small.put(0,0,pixels)
      Imgproc.resize(small,output,gray.size())
      return true
    } finally {
      hulls.forEach { it.release() }
      kernel.release(); hierarchy.release(); small.release(); binary.release()
    }
  }
}

internal object BorderLines {
  private data class Side(val slope:Double,val offset:Double,val score:Double)
  // Fit each side independently. No requirement for the edges to meet
  // at a visible corner or for the contour to be connected.
  fun find(blurred:Mat):List<Point>? {
    val edges=Mat()
    val lines=Mat()
    val w=blurred.cols().toDouble(); val h=blurred.rows().toDouble()
    val width=min(w*.82,h*.52)
    val height=width*88/63
    val sides=arrayOfNulls<Side>(4)
    try {
      Imgproc.Canny(blurred,edges,19.0,60.0)
      Imgproc.HoughLinesP(edges,lines,1.0,Math.PI/180,40,width*.23,width*.12)
      val values=IntArray(lines.rows()*4)
      if (values.isEmpty()) return null
      lines.get(0,0,values)
      for(i in values.indices step 4){
        val x=values[i]-w/2; val y=values[i+1]-h/2
        val dx=values[i+2]-values[i]; val dy=values[i+3]-values[i+1]
        val vertical=abs(dx)<abs(dy)
        val slope=if(vertical) dx.toDouble()/dy else dy.toDouble()/dx
        if(abs(slope)>.42) continue
        val limit=if(vertical) width else height
        val offset=if(vertical) x-y*slope else y-x*slope
        val fraction=abs(offset)/limit
        if(fraction !in 0.27..0.64) continue
        val side=(if(vertical) 0 else 2)+(if(offset>0) 1 else 0)
        val length=if(vertical) abs(dy)/height else abs(dx)/width
        val score=fraction+min(.62,length)*.18
        if(score>(sides[side]?.score ?: 0.0)) sides[side]=Side(slope,offset,score)
      }
      val left=sides[0] ?: return null; val right=sides[1] ?: return null
      val top=sides[2] ?: return null; val bottom=sides[3] ?: return null
      if(abs(left.slope-right.slope)>.25 || abs(top.slope-bottom.slope)>.25 ||
        (right.offset-left.offset)/(bottom.offset-top.offset) !in 0.60..0.83) return null
      fun corner(v:Side,horizontal:Side):Point {
        val x=(v.offset+horizontal.offset*v.slope)/(1-v.slope*horizontal.slope)
        return Point(x+w/2,horizontal.offset+horizontal.slope*x+h/2)
      }
      return listOf(corner(left,top),corner(right,top),corner(right,bottom),corner(left,bottom))
    } finally { lines.release(); edges.release() }
  }
}
