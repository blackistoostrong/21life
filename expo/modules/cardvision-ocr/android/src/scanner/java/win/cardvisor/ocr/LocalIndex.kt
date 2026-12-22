package win.cardvisor.ocr

import android.content.Context
import java.io.DataInputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.security.MessageDigest
import java.util.UUID
import org.json.JSONArray
import org.tukaani.xz.XZInputStream

// CBIX py-v1. Keep the labels packed, materializing strings only for the shortlist.
internal class LabelColumn(private val data:ByteArray,count:Int) {
  private val start=IntArray(count+1)
  init {
    var row=1
    for(i in data.indices)if(data[i]==10.toByte()){
      require(row<count)
      start[row++]=i+1
    }
    require(row==count)
    start[count]=data.size+1
  }
  fun matches(row:Int,value:ByteArray):Boolean{
    if(start[row+1]-start[row]-1!=value.size)return false
    for(i in value.indices)if(data[start[row]+i]!=value[i])return false
    return true
  }
  operator fun get(row:Int)=String(data,start[row],start[row+1]-start[row]-1,Charsets.UTF_8)
}

internal class LocalIndex(
  val ids:ByteBuffer,
  hashes:ByteBuffer,
  val names:LabelColumn,
  val sets:LabelColumn,
  val numbers:LabelColumn
) {
  val count=ids.capacity()/16
  val signatures=LongArray(count*2) { hashes.getLong(it*8) }
  companion object {
    private const val BASE_SHA="6d6967d7a659004f75bf52459b90752d3e6687fc77f60a982586799cf2e983f4"
    fun sha(bytes:ByteArray)=MessageDigest.getInstance("SHA-256").digest(bytes).joinToString(""){"%02x".format(it)}
    fun base(ctx:Context):LocalIndex{
      val raw=ctx.assets.open("cardvisor-base.cbix").use { it.readBytes() }
      require(sha(raw)==BASE_SHA)
      return DataInputStream(XZInputStream(raw.inputStream(),65536)).use { input ->
        val header=ByteArray(36)
        input.readFully(header)
        require(String(header,0,4)=="CBIX" && header[4].toInt()==1 && String(header,6,5)=="py-v1")
        val n=ByteBuffer.wrap(header).order(ByteOrder.LITTLE_ENDIAN).getInt(32)
        require(n in 1..250000)
        fun bytes(len:Int):ByteArray {
          require(len in 1..16000000)
          return ByteArray(len).also { input.readFully(it) }
        }
        fun column()=LabelColumn(bytes(Integer.reverseBytes(input.readInt())),n)
        LocalIndex(ByteBuffer.wrap(bytes(n*16)),ByteBuffer.wrap(bytes(n*16)).order(ByteOrder.LITTLE_ENDIAN),
          column(),column(),column())
      }
    }

    fun extra(raw:ByteArray):LocalIndex{
      require(raw.size in 2..12000000)
      val list=JSONArray(String(raw,Charsets.UTF_8))
      val n=list.length()
      require(n in 1..60000)
      val ids=ByteBuffer.allocate(16*n)
      val hashes=ByteBuffer.allocate(16*n).order(ByteOrder.LITTLE_ENDIAN)
      val names=StringBuilder()
      val sets=StringBuilder()
      val nums=StringBuilder()
      val unique=HashSet<UUID>()
      for(i in 0 until n){
        val row=list.getJSONObject(i)
        val uuid=UUID.fromString(row.getString("id"))
        require(unique.add(uuid))
        ids.putLong(uuid.mostSignificantBits).putLong(uuid.leastSignificantBits)
        val h=row.getString("hash")
        require(h.length==32)
        for(j in 0 until 32 step 2){
          val hi=Character.digit(h[j],16);val lo=Character.digit(h[j+1],16)
          require(hi>=0 && lo>=0)
          hashes.put((hi*16+lo).toByte())
        }
        fun field(key:String,buf:StringBuilder){
          val text=row.getString(key)
          require(text.isNotBlank()&&text.length<=512&&'\n' !in text)
          if(i>0)buf.append('\n')
          buf.append(text)
        }
        field("name",names);field("set",sets);field("number",nums)
      }
      fun column(buf:StringBuilder)=LabelColumn(buf.toString().toByteArray(),n)
      return LocalIndex(ids,hashes,column(names),column(sets),column(nums))
    }
  }
}

internal object IndexStore {
  @Volatile var tables:List<LocalIndex> = emptyList()
    private set

  @Synchronized fun load(ctx:Context) {
    if (tables.isNotEmpty()) return
    val base = LocalIndex.base(ctx)
    tables = listOf(base)
    val extra = ctx.assets.open("cardvisor-extra.json").use { LocalIndex.extra(it.readBytes()) }
    tables = listOf(base, extra)
  }
}
