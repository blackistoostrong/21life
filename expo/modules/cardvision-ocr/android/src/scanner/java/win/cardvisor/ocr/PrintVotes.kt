package win.cardvisor.ocr

// All evidence expires quickly. Never join OCR tokens from different candidate sets.
internal class PrintVotes {
  private var last = 0L
  private var name: String? = null
  private var frames = 0
  private var gap = 0
  private var candidates = emptySet<String>()
  private val sets = mutableMapOf<String,Int>()
  private val numbers = mutableMapOf<String,Int>()
  private val languages = mutableMapOf<String,Int>()
  private val paired = mutableSetOf<String>()

  fun reset() {
    frames=0; gap=0; name=null; candidates=emptySet()
    clearEvidence()
  }

  fun clearEvidence() {
    sets.clear(); numbers.clear(); languages.clear(); paired.clear()
  }

  fun add(now:Long, title:String?, prints:List<Map<*,*>>, footer:String?, inGame:Boolean):Map<String,Any?>? {
    if (title == null) { if (++gap > 1) reset(); return null }
    val ids = prints.map { it["id"].toString() }.toSet()
    if (title != name || now-last > 650 || ids.isEmpty() != candidates.isEmpty() ||
        ids.isNotEmpty() && ids.intersect(candidates).isEmpty()) reset()
    gap=0; last=now; name=title; frames++
    candidates = if (frames==1) ids else candidates.intersect(ids)
    if (ids.isEmpty() && frames < 3) return null
    if (inGame && frames < 2) return null
    val tokens = footer.orEmpty().lowercase().split(Regex("[^a-z0-9]+"))
      .filter { it.isNotBlank() }.map { it.trimStart('0') }.toSet()
    for (lang in listOf("it","en")) if (lang in tokens) languages[lang]=(languages[lang]?:0)+1
    val matches = prints.filter {
      val id = it["id"].toString()
      val set = it["set"].toString().lowercase()
      val number = it["number"].toString().lowercase().trimStart('0')
      val hasSet = set.length >= 3 && set in tokens
      val hasNum = number.isNotEmpty() && number in tokens
      if (hasSet) sets[id]=(sets[id]?:0)+1
      if (hasNum) numbers[id]=(numbers[id]?:0)+1
      if (hasSet && hasNum) paired.add(id)
      id in candidates && (sets[id]?:0)>=2 && (numbers[id]?:0)>=2
    }
    val verified = matches.singleOrNull()?.get("id")?.toString()?.takeIf { it in paired }
    val language = languages.keys.singleOrNull()?.takeIf { (languages[it]?:0)>=2 }
    if (!inGame && frames < 4 && (verified == null || language == null)) return null
    return mapOf("name" to title, "confirmed" to verified, "language" to language, "candidates" to ids.toList())
  }
}
