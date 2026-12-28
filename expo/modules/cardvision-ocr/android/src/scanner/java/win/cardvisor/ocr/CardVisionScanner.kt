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
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.FocusMeteringAction
import androidx.camera.core.Camera
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import android.util.Size
import android.os.SystemClock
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
  private val warming = java.util.concurrent.atomic.AtomicBoolean(false)

  fun prepare(context:android.content.Context) {
    if (IndexStore.tables.isNotEmpty() || !warming.compareAndSet(false,true)) return
    val app = context.applicationContext
    kotlin.concurrent.thread(name="CardVision catalog", priority=Thread.NORM_PRIORITY-1) {
      try { IndexStore.load(app) }
      catch (_:Exception) { /* Scan retries loading and can still use title OCR. */ }
      finally { warming.set(false) }
    }
  }

  fun scan(activity: Activity?, italian: Boolean, inGame: Boolean, promise: Promise) {
    val host = activity as? ComponentActivity
    if (host == null) return promise.reject("CAMERA_UNAVAILABLE", "No camera host", null)
    host.runOnUiThread {
      if (host.isFinishing || host.isDestroyed || current != null) {
        promise.resolve(null)
        return@runOnUiThread
      }
      try {
        val session = Session(host, italian, inGame, promise)
        current = session
        session.start()
      } catch (e: Exception) {
        current?.finish(error=e) ?: promise.reject("CAMERA_UNAVAILABLE","Camera unavailable",e)
      }
    }
  }

  private class Session(val host: ComponentActivity, val it: Boolean, val inGame: Boolean, val promise: Promise) : DefaultLifecycleObserver {
    val dialog = Dialog(host,android.R.style.Theme_Material_NoActionBar_Fullscreen)
    val preview = PreviewView(host)
    val status = TextView(host)
    val main = ContextCompat.getMainExecutor(host)
    val worker = Executors.newSingleThreadExecutor()
    val recognizer = lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }
    val useCase = Preview.Builder().build()
    var provider: ProcessCameraProvider? = null
    @Volatile var closed = false
    val analysis = ImageAnalysis.Builder()
      .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
      .setResolutionSelector(ResolutionSelector.Builder().setResolutionStrategy(
        ResolutionStrategy(Size(1280,960), ResolutionStrategy.FALLBACK_RULE_CLOSEST_HIGHER_THEN_LOWER)
      ).build()).build()
    val memory = FrameMemory()
    val votes = PrintVotes()
    var lastFrame = 0L
    var lastFocus = 0L
    var camera: Camera? = null
    var dim = false
    var glareFrames = 0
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
      worker.execute {
        if (IndexStore.tables.isEmpty()) runCatching { IndexStore.load(host.applicationContext) }
        if (!inGame && !closed) runCatching { recognizer.value }
      }
      val future = ProcessCameraProvider.getInstance(host)
      future.addListener({
        if (!closed) try {
          val camera = future.get()
          provider = camera
          useCase.setSurfaceProvider(preview.surfaceProvider)
          preview.post {
            if (!closed) try {
              val rotation = preview.display?.rotation ?: 0
              analysis.targetRotation = rotation
              useCase.targetRotation = rotation
              analysis.setAnalyzer(worker) { image ->
                try { sample(image) }
                catch (e: Exception) { main.execute { finish(error=e) } }
                finally { image.close() }
              }
              val group = androidx.camera.core.UseCaseGroup.Builder().addUseCase(useCase).addUseCase(analysis)
              preview.viewPort?.let { group.setViewPort(it) }
              this.camera = camera.bindToLifecycle(host, CameraSelector.DEFAULT_BACK_CAMERA, group.build())
              preview.postDelayed({ focus() }, 300)
            } catch (e:Exception) { finish(error=e) }
          }
        } catch(e:Exception) { finish(error=e) }
      },main)
    }

    private fun focus() {
      if (closed || preview.width == 0 || SystemClock.elapsedRealtime()-lastFocus < 1800) return
      lastFocus = SystemClock.elapsedRealtime()
      val point = preview.meteringPointFactory.createPoint(preview.width*.5f, preview.height*.5f, .43f)
      val action = FocusMeteringAction.Builder(point,FocusMeteringAction.FLAG_AF or FocusMeteringAction.FLAG_AE).build()
      camera?.let { if (it.cameraInfo.isFocusMeteringSupported(action)) it.cameraControl.startFocusAndMetering(action) }
    }

    private fun feedback(glare:Boolean, name:String?, refocus:Boolean) {
      if (closed) return
      glareFrames = (glareFrames + if (glare) 1 else -1).coerceIn(0,6)
      val reduce = if (dim) glareFrames > 0 else glareFrames >= 4
      camera?.let { cam ->
        val state = cam.cameraInfo.exposureState
        if (reduce != dim && state.isExposureCompensationSupported && state.exposureCompensationRange.lower < 0) {
          dim = reduce
          cam.cameraControl.setExposureCompensationIndex(if (dim) -1 else 0)
        }
      }
      if (refocus) focus()
      status.text = name ?: if (glareFrames >= 3) {
        if (it) "Inclina appena la carta per spostare il riflesso" else "Tilt the card slightly to move the glare"
      } else instructions
    }

    private fun sample(image:ImageProxy) {
      val now = SystemClock.elapsedRealtime()
      if (closed || now-lastFrame < 65) return
      lastFrame = now
      val detection = Vision.detect(image,memory,inGame)
      val title = detection?.get("title") as? Bitmap
      val footer = detection?.get("footer") as? Bitmap
      try {
        val visual = detection?.get("name") as? String
        val prints = (detection?.get("prints") as? List<*>)?.filterIsInstance<Map<*,*>>().orEmpty()
        if (visual == null) misses++ else misses = 0
        fun read(bitmap:Bitmap) = runCatching {
          Tasks.await(recognizer.value.process(InputImage.fromBitmap(bitmap,0))).text
        }.getOrNull()
        val name = visual ?: title?.takeIf { misses >= 3 }?.let { bitmap ->
          read(bitmap)?.lineSequence()?.map { line -> line.trim().trimEnd { !it.isLetter() } }
            ?.firstOrNull { line -> line.length in 2..75 && line.count { c -> c.isLetter() } >= 2 }
        }
        val footerText = if (footer != null && !inGame && visual != null) read(footer) else null
        if (memory.changed && visual != null) votes.clearEvidence()
        val result = votes.add(now,name,prints,footerText,inGame)
        val glare = memory.glare
        val refocus = misses >= 8
        main.execute {
          if (result != null) finish(result) else feedback(glare,name,refocus)
        }
      } finally { title?.recycle(); footer?.recycle() }
    }

    override fun onStop(owner:LifecycleOwner) = finish()
    override fun onDestroy(owner:LifecycleOwner) = finish()
    fun finish(name:Map<String,Any?>?=null,error:Exception?=null) {
      if (closed) return
      closed = true
      current = null
      host.lifecycle.removeObserver(this)
      analysis.clearAnalyzer()
      provider?.unbind(useCase,analysis)
      dialog.dismiss()
      worker.execute { memory.close(); if (recognizer.isInitialized()) recognizer.value.close() }
      worker.shutdown()
      if (error == null) promise.resolve(name)
      else promise.reject("CAMERA_UNAVAILABLE","Cannot read camera",error)
    }
  }
}
