// CameraX preview + local CardVisor recognition. No camera intent or photo files.
package win.cardvisor.ocr

import android.app.Activity
import android.app.Dialog
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.camera.core.CameraSelector
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import java.util.concurrent.Executors

object CardVisionScanner {
  const val available = true
  private var current: Session? = null

  fun scan(activity: Activity?, italian: Boolean, promise: Promise) {
    val host = activity as? ComponentActivity
    if (host == null) return promise.reject("CAMERA_UNAVAILABLE", "No camera host", null)
    host.runOnUiThread {
      if (host.isFinishing || host.isDestroyed || current != null) {
        promise.resolve(null)
        return@runOnUiThread
      }
      try {
        val session = Session(host, italian, promise)
        current = session
        session.start()
      } catch (e: Exception) {
        current?.finish(error=e) ?: promise.reject("CAMERA_UNAVAILABLE","Camera unavailable",e)
      }
    }
  }

  private class Session(val host: ComponentActivity, val it: Boolean, val promise: Promise) : DefaultLifecycleObserver {
    val dialog = Dialog(host,android.R.style.Theme_Material_NoActionBar_Fullscreen)
    val preview = PreviewView(host)
    val status = TextView(host)
    val main = ContextCompat.getMainExecutor(host)
    val worker = Executors.newSingleThreadExecutor()
    val reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
    val useCase = Preview.Builder().build()
    var provider: ProcessCameraProvider? = null
    var closed = false
    var previous: String? = null
    var previousPrint: String? = null
    var repeats = 0
    var misses = 0
    val instructions = if (it) "Inquadra la carta intera, in verticale" else "Fit the entire upright card in the frame"
    fun dp(n:Int) = (n * host.resources.displayMetrics.density).toInt()

    fun start() {
      val root = FrameLayout(host)
      root.setBackgroundColor(Color.BLACK)
      preview.implementationMode = PreviewView.ImplementationMode.COMPATIBLE
      root.addView(preview,FrameLayout.LayoutParams(-1,-1))
      val guide = View(host)
      guide.background = GradientDrawable().apply {
        setStroke(dp(2),Color.rgb(183,245,120))
        cornerRadius = dp(14).toFloat()
      }
      root.addView(guide,FrameLayout.LayoutParams(0,0,Gravity.CENTER))
      root.addOnLayoutChangeListener { _,l,t,r,b,ol,ot,oright,ob ->
        if (r-l != oright-ol || b-t != ob-ot) {
          val w = minOf((r-l)*82/100,(b-t)*52/100)
          guide.layoutParams=FrameLayout.LayoutParams(w,w*88/63,Gravity.CENTER)
        }
      }
      status.apply {
        text = instructions
        gravity = Gravity.CENTER
        setTextColor(Color.WHITE)
        textSize = 16f
        setPadding(dp(12),dp(14),dp(12),dp(14))
        setBackgroundColor(0xCC0A100D.toInt())
      }
      root.addView(status,FrameLayout.LayoutParams(-1,-2,Gravity.BOTTOM))
      val close = TextView(host).apply {
        text = if (it) "Chiudi" else "Close"
        gravity = Gravity.CENTER
        setTextColor(Color.WHITE)
        setBackgroundColor(0xCC0A100D.toInt())
        textSize = 17f
        setOnClickListener { finish() }
      }
      root.addView(close,FrameLayout.LayoutParams(dp(96),dp(54),Gravity.TOP or Gravity.END))
      dialog.setContentView(root)
      dialog.setOnCancelListener { finish() }
      dialog.show()
      host.lifecycle.addObserver(this)
      worker.execute { runCatching { IndexStore.load(host.applicationContext) } }
      val future = ProcessCameraProvider.getInstance(host)
      future.addListener({
        if (!closed) try {
          val camera = future.get()
          provider = camera
          useCase.setSurfaceProvider(preview.surfaceProvider)
          camera.bindToLifecycle(host,CameraSelector.DEFAULT_BACK_CAMERA,useCase)
          preview.postDelayed({ sample() },350)
        } catch(e:Exception) { finish(error=e) }
      },main)
    }

    private fun sample() {
      if (closed) return
      val started = android.os.SystemClock.uptimeMillis()
      val frame = try { preview.bitmap } catch(e:Exception) { finish(error=e); return }
      if (frame == null) {
        if (++misses > 50) finish(error=IllegalStateException("Preview unavailable"))
        else preview.postDelayed({ sample() },160)
        return
      }
      misses = 0
      worker.execute {
        var title: Bitmap? = null
        var footer: Bitmap? = null
        try {
          val detection = Vision.detect(frame)
          title = detection?.get("title") as? Bitmap
          val visual = detection?.get("name") as? String
          footer = detection?.get("footer") as? Bitmap
          val tokens = footer?.let { bitmap ->
            runCatching { Tasks.await(reader.process(InputImage.fromBitmap(bitmap,0))).text }
              .getOrNull()?.lowercase()?.split(Regex("[^a-z0-9]+"))?.filter { it.isNotEmpty() }
              ?.map { it.trimStart('0') }?.toSet()
          }.orEmpty()
          val prints = (detection?.get("prints") as? List<*>)?.filterIsInstance<Map<*,*>>().orEmpty()
          val verified = prints.filter { candidate ->
            val set = candidate["set"].toString().lowercase()
            val number = candidate["number"].toString().lowercase().trimStart('0')
            set.length >= 3 && set in tokens && number.isNotEmpty() && number in tokens
          }.map { it["id"].toString() }.distinct().singleOrNull()
          val name = visual ?: title?.let { bitmap ->
            Tasks.await(reader.process(InputImage.fromBitmap(bitmap,0))).text.lineSequence()
              .map { line -> line.trim().trimEnd { !it.isLetter() } }
              .firstOrNull { line -> line.length in 2..75 && line.count { c -> c.isLetter() } >= 2 }
          }
          main.execute {
            if (!closed) {
              repeats = if (name != null && name == previous) repeats+1 else 1
              val consistent = verified != null && verified == previousPrint && previous == name
              previousPrint = verified
              previous = name
              if (name != null && repeats >= (if (consistent) 2 else 3)) {
                finish(mapOf("name" to name, "confirmed" to (if (consistent) verified else null),
                  "candidates" to prints.map { it["id"].toString() }))
              } else {
                status.text = name ?: if (detection == null) instructions
                  else if (it) "Tieni ferma la carta ed evita i riflessi" else "Hold steady and avoid glare"
                // Count processing time towards the interval. Never queue stale frames.
                val interval = if (name == null) 155L else 115L
                val elapsed = android.os.SystemClock.uptimeMillis() - started
                preview.postDelayed({ sample() }, (interval - elapsed).coerceAtLeast(32L))
              }
            }
          }
        } catch(e:Exception) { main.execute { finish(error=e) } }
        finally { title?.recycle(); footer?.recycle(); frame.recycle() }
      }
    }

    override fun onStop(owner:LifecycleOwner) = finish()
    override fun onDestroy(owner:LifecycleOwner) = finish()
    fun finish(name:Map<String,Any?>?=null,error:Exception?=null) {
      if (closed) return
      closed = true
      current = null
      host.lifecycle.removeObserver(this)
      provider?.unbind(useCase)
      dialog.dismiss()
      worker.execute { reader.close() }
      worker.shutdown()
      if (error == null) promise.resolve(name)
      else promise.reject("CAMERA_UNAVAILABLE","Cannot read camera",error)
    }
  }
}
