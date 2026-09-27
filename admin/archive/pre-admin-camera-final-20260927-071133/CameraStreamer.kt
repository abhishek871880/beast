package com.beast.agent.camera

import android.content.Context
import android.graphics.Bitmap
import android.graphics.ImageFormat
import android.util.Size
import android.util.Log
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.LifecycleRegistry
import java.io.ByteArrayOutputStream
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicLong

class CameraStreamer(
    private val context: Context,
    private val owner: LifecycleOwner,
    private val previewView: PreviewView?,
    private val facing: String = "back",
    private val onFrame: (ByteArray, Int, Int) -> Unit,
    private val onStarted: () -> Unit = {},
    private val onError: (Throwable) -> Unit = {}
) {
    private val executor = Executors.newSingleThreadExecutor()
    private var provider: ProcessCameraProvider? = null
    private val cameraLifecycle = CameraLifecycleOwner()
    private var stopped = false
    private val frameCount = AtomicLong(0)

    fun start() {
        stopped = false
        ContextCompat.getMainExecutor(context).execute { cameraLifecycle.start() }
        val future = ProcessCameraProvider.getInstance(context)
        future.addListener({
            if (stopped) return@addListener
            try {
                provider = future.get()
                val analysis = ImageAnalysis.Builder()
                    .setTargetResolution(Size(640, 480))
                    .setOutputImageFormat(ImageAnalysis.OUTPUT_IMAGE_FORMAT_RGBA_8888)
                    .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                    .build()
                analysis.setAnalyzer(executor) { image ->
                    try {
                        val jpeg = rgbaToJpeg(image)
                        val n = frameCount.incrementAndGet()
                        if (n == 1L || n % 30L == 0L) Log.i("BeastCamera", "FRAME_OK #"+n+" "+image.width+"x"+image.height+" jpeg="+jpeg.size)
                        onFrame(jpeg, image.width, image.height)
                    } catch (t: Throwable) {
                        Log.e("BeastCamera", "FRAME_ERROR", t)
                        onError(t)
                    } finally {
                        image.close()
                    }
                }
                val selector = if (facing.equals("front", true)) CameraSelector.DEFAULT_FRONT_CAMERA else CameraSelector.DEFAULT_BACK_CAMERA
                provider?.unbindAll()
                provider?.bindToLifecycle(cameraLifecycle, selector, analysis)
                    ?: throw IllegalStateException("Camera provider unavailable")
                Log.i("BeastCamera", "CAMERA_BOUND facing="+facing)
                onStarted()
            } catch (t: Throwable) {
                Log.e("BeastCamera", "CAMERA_ERROR", t)
                onError(t)
            }
        }, ContextCompat.getMainExecutor(context))
    }

    fun stop() {
        stopped = true
        ContextCompat.getMainExecutor(context).execute {
            cameraLifecycle.stop()
            try { provider?.unbindAll() } catch (_: Throwable) {}
            provider = null
        }
        executor.shutdownNow()
    }

    private fun rgbaToJpeg(image: ImageProxy): ByteArray {
        if (image.format != ImageFormat.FLEX_RGBA_8888 && image.format != 0x1) {
            // CameraX RGBA_8888 normally reports ImageFormat.FLEX_RGBA_8888.
        }
        val plane = image.planes.firstOrNull() ?: throw IllegalStateException("RGBA plane unavailable")
        val buffer = plane.buffer
        val rowStride = plane.rowStride
        val pixelStride = plane.pixelStride
        val width = image.width
        val height = image.height
        val rowBytes = width * 4
        val raw = ByteArray(rowBytes * height)
        for (row in 0 until height) {
            val srcBase = row * rowStride
            val dstBase = row * rowBytes
            for (col in 0 until width) {
                val src = srcBase + col * pixelStride
                raw[dstBase + col * 4] = buffer.get(src)
                raw[dstBase + col * 4 + 1] = buffer.get(src + 1)
                raw[dstBase + col * 4 + 2] = buffer.get(src + 2)
                raw[dstBase + col * 4 + 3] = buffer.get(src + 3)
            }
        }
        val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        bitmap.copyPixelsFromBuffer(java.nio.ByteBuffer.wrap(raw))
        val out = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.JPEG, 65, out)
        bitmap.recycle()
        return out.toByteArray()
    }
}


private class CameraLifecycleOwner : LifecycleOwner {
    private val registry = LifecycleRegistry(this)
    init { registry.currentState = Lifecycle.State.CREATED }
    override val lifecycle: Lifecycle get() = registry
    fun start() { registry.currentState = Lifecycle.State.RESUMED }
    fun stop() { registry.currentState = Lifecycle.State.DESTROYED }
}
