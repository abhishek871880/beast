package com.beast.agent

import androidx.activity.ComponentActivity
import android.os.Bundle
import android.util.Size
import android.widget.TextView
import androidx.camera.core.*
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import com.google.zxing.*
import com.google.zxing.common.HybridBinarizer
import java.util.concurrent.Executors

class QrScannerActivity : ComponentActivity() {
    private lateinit var preview: PreviewView
    private val executor=Executors.newSingleThreadExecutor()
    private var done=false

    override fun onCreate(state:Bundle?) {
        super.onCreate(state)
        preview=PreviewView(this)
        setContentView(preview)
        startScanner()
    }

    private fun startScanner() {
        val future=ProcessCameraProvider.getInstance(this)
        future.addListener({
            val provider=future.get()
            val cameraPreview=Preview.Builder().build().also { it.surfaceProvider=preview.surfaceProvider }
            val analysis=ImageAnalysis.Builder()
                .setTargetResolution(Size(1280,720))
                .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                .build()
            analysis.setAnalyzer(executor){ image -> decode(image) }
            provider.unbindAll()
            provider.bindToLifecycle(this,CameraSelector.DEFAULT_BACK_CAMERA,cameraPreview,analysis)
        },ContextCompat.getMainExecutor(this))
    }

    private fun decode(proxy:ImageProxy) {
        if(done){proxy.close();return}
        val plane=proxy.planes.firstOrNull()
        if(plane==null){proxy.close();return}
        try {
            val data=plane.buffer
            val bytes=ByteArray(data.remaining())
            data.get(bytes)
            val source=PlanarYUVLuminanceSource(bytes,plane.rowStride,proxy.height,0,0,proxy.width,proxy.height,false)
            val reader=MultiFormatReader()
            val hints=mapOf(DecodeHintType.POSSIBLE_FORMATS to listOf(BarcodeFormat.QR_CODE))
            var result: Result?=null
            val variants=listOf(source,source.rotateCounterClockwise(),source.rotateCounterClockwise().rotateCounterClockwise())
            for(v in variants){
                try { result=reader.decode(BinaryBitmap(HybridBinarizer(v)),hints); break } catch(_:Exception){}
            }
            val text=result?.text ?: return
            if(text.startsWith("BEAST1:")){
                done=true
                runOnUiThread{
                    val code=text.removePrefix("BEAST1:").trim()
                    val clip=getSystemService(CLIPBOARD_SERVICE) as android.content.ClipboardManager
                    clip.setPrimaryClip(android.content.ClipData.newPlainText("Beast enrollment code",code))
                    android.widget.Toast.makeText(this,"Enrollment code copied",android.widget.Toast.LENGTH_SHORT).show()
                    finish()
                }
            }
        } catch(_:Exception) {} finally { proxy.close() }
    }

    override fun onDestroy(){
        try{ProcessCameraProvider.getInstance(this).get().unbindAll()}catch(_:Exception){}
        executor.shutdownNow()
        super.onDestroy()
    }
}
