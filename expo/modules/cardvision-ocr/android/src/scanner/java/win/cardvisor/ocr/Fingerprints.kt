package win.cardvisor.ocr

import java.util.UUID
import org.opencv.core.*
import org.opencv.imgproc.Imgproc

internal object Fingerprints {
  fun live(gray:Mat, artGlare:Boolean=false, frameGlare:Boolean=false):List<Map<String,Any>> {
    if(IndexStore.tables.isEmpty())return emptyList()
    val mono=Mat()
    return try { gray.convertTo(mono,CvType.CV_64F); lookup(mono,artGlare,frameGlare) }
    finally { mono.release() }
  }

  private fun fingerprint(image:Mat):Long {
    val dst=Mat()
    try {
      Imgproc.resize(image,dst,Size(64.0,64.0),0.0,0.0,Imgproc.INTER_AREA)
      Core.dct(dst,dst)
      val coeff=DoubleArray(64)
      val row=DoubleArray(8)
      for (r in 0..7) {
        dst.get(r,0,row)
        row.copyInto(coeff,r*8)
      }
      val sorted=coeff.copyOfRange(1,64)
      sorted.sort()
      val mid=sorted[31]
      var bits=0L
      for(i in coeff.indices) if(coeff[i]>mid) bits=bits or (1L shl i)
      return bits
    } finally { dst.release() }
  }

  private fun lookup(mono:Mat,artGlare:Boolean,frameGlare:Boolean):List<Map<String,Any>> {
      val full=fingerprint(mono)
      val art:Long
      val block=mono.submat((mono.rows()*.11).toInt(),(mono.rows()*.56).toInt(),(mono.cols()*.09).toInt(),(mono.cols()*.91).toInt())
      try { art=fingerprint(block) } finally { block.release() }
    val tables=IndexStore.tables
    val top=java.util.PriorityQueue<Candidate>(compareByDescending { it.cost })
    for(table in tables){
      val hashes=table.signatures
      for(i in 0 until table.count){
        val a=java.lang.Long.bitCount(art xor hashes[i*2+1])
        if(a>20 && !artGlare)continue
        val b=java.lang.Long.bitCount(full xor hashes[i*2])
        // Discount only the obscured region, and require a close match elsewhere.
        val cost=when {
          artGlare && !frameGlare && b<=10 && a<=26 -> minOf(2*a+b, a+2*b)
          frameGlare && !artGlare && a<=7 -> minOf(2*a+b, 3*a+b/2)
          else -> 2*a+b
        }
        if(cost<=56 && (top.size<8 || cost<top.peek()!!.cost)){
          top.add(Candidate(table,i,cost))
          if(top.size>8)top.remove()
        }
      }
    }
    return top.sortedBy { it.cost }.map { (table,row,cost) ->
      val i=row*16
      mapOf("id" to UUID(table.ids.getLong(i),table.ids.getLong(i+8)).toString(),"cost" to cost,
        "name" to table.names[row],"set" to table.sets[row],"number" to table.numbers[row])
    }
  }
  private data class Candidate(val table:LocalIndex,val row:Int,val cost:Int)
}
