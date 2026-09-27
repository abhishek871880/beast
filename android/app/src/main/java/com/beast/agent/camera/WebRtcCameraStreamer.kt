package com.beast.agent.camera
import android.content.Context
import android.graphics.ImageFormat
import android.graphics.Rect
import android.graphics.YuvImage
import android.util.Log
import org.json.JSONObject
import org.webrtc.*
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.util.concurrent.atomic.AtomicReference

class WebRtcCameraStreamer(
    private val context: Context,
    private val facing: String,
    private val onSignal: (String) -> Unit,
    private val onState: (String) -> Unit,
    private val onSnapshot: (ByteArray, Int, Int) -> Unit
) {
    private val egl = EglBase.create()
    private val latest = AtomicReference<Triple<ByteArray,Int,Int>?>(null)
    private var factory: PeerConnectionFactory? = null
    private var peer: PeerConnection? = null
    private var capturer: CameraVideoCapturer? = null
    private var source: VideoSource? = null
    private var track: VideoTrack? = null
    private var surfaceHelper: SurfaceTextureHelper? = null
    private var started = false
    private var currentFront = facing.equals("front",true)
    private var activeViewerSession: String? = null
    private var offerPending = false
    private var lastOfferSignal: String? = null
    private var sender: RtpSender? = null
    @Volatile private var mediaSending = true

    init {
        PeerConnectionFactory.initialize(PeerConnectionFactory.InitializationOptions.builder(context)
            .setEnableInternalTracer(false).createInitializationOptions())
        factory = PeerConnectionFactory.builder()
            .setVideoEncoderFactory(DefaultVideoEncoderFactory(egl.eglBaseContext,true,true))
            .setVideoDecoderFactory(DefaultVideoDecoderFactory(egl.eglBaseContext))
            .createPeerConnectionFactory()
    }

    fun start() {
        if (started) return
        started = true
        try {
            val f = factory ?: error("webrtc_factory_unavailable")
            val e = Camera2Enumerator(context)
            val name = e.deviceNames.firstOrNull { e.isFrontFacing(it)==facing.equals("front",true) }
                ?: e.deviceNames.firstOrNull() ?: error("camera_not_found")
            capturer = e.createCapturer(name, object: CameraVideoCapturer.CameraEventsHandler {
                override fun onCameraError(s:String)=onState("camera_error:"+s)
                override fun onCameraDisconnected()=onState("camera_disconnected")
                override fun onCameraFreezed(s:String)=onState("camera_freezed:"+s)
                override fun onCameraOpening(s:String)=onState("camera_opening:"+s)
                override fun onFirstFrameAvailable()=onState("first_frame")
                override fun onCameraClosed()=onState("camera_closed")
            }) ?: error("capturer_unavailable")
            peer = createPeerConnection(f)
            source=f.createVideoSource(false)
            surfaceHelper=SurfaceTextureHelper.create("BeastWebRTC",egl.eglBaseContext)
            capturer!!.initialize(surfaceHelper,context,source!!.capturerObserver)
            capturer!!.startCapture(1280,720,30)
            track=f.createVideoTrack("BEAST_CAMERA",source)
            track!!.setEnabled(true)
            track!!.addSink(VideoSink { frame ->
                try {
                    if(mediaSending && (latest.get()==null || System.nanoTime()/1000000000L%2L==0L)) frameToJpeg(frame)?.let{latest.set(it);onSnapshot(it.first,it.second,it.third)}
                } catch(t:Throwable){Log.w("BeastWebRTC","frame_jpeg_failed",t)}
            })
            sender = peer!!.addTrack(track,listOf("BEAST_CAMERA_STREAM"))
            mediaSending = true
            onState("capturing")
        } catch(t:Throwable) {
            started=false
            onState("error:"+(t.message ?: t.javaClass.simpleName))
            cleanup()
        }
    }

    private fun createPeerConnection(f:PeerConnectionFactory):PeerConnection {
        return f.createPeerConnection(
            listOf(PeerConnection.IceServer.builder("stun:stun.l.google.com:19302").createIceServer()),
            object:PeerConnection.Observer {
                override fun onIceCandidate(c:IceCandidate){ onSignal(JSONObject().put("type","ice").put("sdpMid",c.sdpMid ?: "").put("sdpMLineIndex",c.sdpMLineIndex).put("candidate",c.sdp).toString()) }
                override fun onIceConnectionChange(s:PeerConnection.IceConnectionState){onState("ice:"+s)}
                override fun onIceGatheringChange(s:PeerConnection.IceGatheringState){onState("gathering:"+s)}
                override fun onConnectionChange(s:PeerConnection.PeerConnectionState){onState("connection:"+s)}
                override fun onSignalingChange(s:PeerConnection.SignalingState){}
                override fun onIceConnectionReceivingChange(b:Boolean){}
                override fun onAddStream(s:MediaStream){}
                override fun onRemoveStream(s:MediaStream){}
                override fun onDataChannel(d:DataChannel){}
                override fun onRenegotiationNeeded(){}
                override fun onSelectedCandidatePairChanged(e:CandidatePairChangeEvent){}
                override fun onTrack(t:RtpTransceiver){}
                override fun onIceCandidatesRemoved(c:Array<out IceCandidate>){}
            }) ?: error("peer_connection_unavailable")
    }

    private fun resetPeerForViewer(){
        val f=factory ?: return
        val t=track ?: return
        try{peer?.close();peer?.dispose()}catch(_:Throwable){}
        peer=createPeerConnection(f)
        sender=peer?.addTrack(t,listOf("BEAST_CAMERA_STREAM"))
        onState("viewer_peer_reset")
    }

    fun createOffer() {
        val p=peer ?: return
        p.createOffer(object:SdpObserverAdapter(){
            override fun onCreateSuccess(d:SessionDescription){
                p.setLocalDescription(object:SdpObserverAdapter(){
                    override fun onSetSuccess(){
                        val signal=JSONObject().put("type","offer").put("sdp",d.description).toString()
                        lastOfferSignal=signal
                        offerPending=true
                        onSignal(signal)
                    }
                    override fun onSetFailure(e:String){onState("local_sdp_error:"+e)}
                },d)
            }
            override fun onCreateFailure(e:String){onState("offer_error:"+e)}
        },MediaConstraints())
    }
    fun handleSignal(json:String){
        val j=JSONObject(json)
        when(j.optString("type")){
            "start"->{
                val session=j.optString("viewerSession","")
                if(session.isNotEmpty() && session==activeViewerSession){
                    if(offerPending) lastOfferSignal?.let { onSignal(it) }
                    return
                }else{
                    activeViewerSession=if(session.isEmpty()) null else session
                    offerPending=false
                    lastOfferSignal=null
                    resetPeerForViewer()
                    createOffer()
                }
            }
            "answer"->peer?.setRemoteDescription(object:SdpObserverAdapter(){
                override fun onSetSuccess(){
                    offerPending=false
                    onState("remote_answer_set")
                    if(j.has("mediaEnabled")) setMediaSending(j.optBoolean("mediaEnabled",true))
                }
                override fun onSetFailure(e:String){onState("answer_error:"+e)}
            },SessionDescription(SessionDescription.Type.ANSWER,j.optString("sdp")))
            "media_state"->setMediaSending(j.optBoolean("enabled",true))
            "ice"->peer?.addIceCandidate(IceCandidate(j.optString("sdpMid"),j.optInt("sdpMLineIndex"),j.optString("candidate")))
        }
    }

    fun setMediaSending(enabled:Boolean):Boolean{
        val t=track ?: return false
        val s=sender ?: return false
        if(mediaSending==enabled)return true
        return try{
            if(enabled){
                t.setEnabled(true)
                val ok=s.setTrack(t,false)
                if(ok){mediaSending=true;onState("media_on")}else t.setEnabled(false)
                ok
            }else{
                val ok=s.setTrack(null,false)
                if(ok){t.setEnabled(false);mediaSending=false;onState("media_off")}
                ok
            }
        }catch(t:Throwable){onState("media_state_error:"+(t.message ?: t.javaClass.simpleName));false}
    }

    fun snapshot():Boolean{
        if(!mediaSending)return false
        val v=latest.get() ?: return false
        onSnapshot(v.first,v.second,v.third)
        return true
    }

    fun switchCamera(target:String):Boolean{
        val c=capturer ?: return false
        val wantFront=target.equals("front",true)
        if(wantFront==currentFront){onState("camera_switched:"+(if(currentFront)"front" else "back"));return true}
        c.switchCamera(object:CameraVideoCapturer.CameraSwitchHandler{
            override fun onCameraSwitchDone(isFrontCamera:Boolean){currentFront=isFrontCamera;onState("camera_switched:"+(if(isFrontCamera)"front" else "back"))}
            override fun onCameraSwitchError(errorDescription:String){onState("camera_switch_error:"+errorDescription)}
        })
        return true
    }

    fun stop(){cleanup();onState("stopped")}

    private fun frameToJpeg(frame:VideoFrame):Triple<ByteArray,Int,Int>?{
        val b=frame.buffer.toI420() ?: return null
        try{
            val w=b.width; val h=b.height; val cw=(w+1)/2; val ch=(h+1)/2
            val y=copyPlane(b.dataY,b.strideY,w,h)
            val u=copyPlane(b.dataU,b.strideU,cw,ch)
            val v=copyPlane(b.dataV,b.strideV,cw,ch)
            val nv21=ByteArray(w*h+2*cw*ch)
            System.arraycopy(y,0,nv21,0,y.size)
            var p=y.size
            for(r in 0 until ch) for(c in 0 until cw){nv21[p++]=v[r*cw+c];nv21[p++]=u[r*cw+c]}
            val out=ByteArrayOutputStream()
            YuvImage(nv21,ImageFormat.NV21,w,h,null).compressToJpeg(Rect(0,0,w,h),88,out)
            return Triple(out.toByteArray(),w,h)
        } finally {b.release()}
    }

    private fun copyPlane(src:ByteBuffer,stride:Int,w:Int,h:Int):ByteArray{
        val out=ByteArray(w*h);val d=src.duplicate()
        for(r in 0 until h){d.position(r*stride);d.get(out,r*w,w)}
        return out
    }

    private fun cleanup(){
        try{capturer?.stopCapture()}catch(_:Throwable){}
        capturer?.dispose();capturer=null
        peer?.close();peer?.dispose();peer=null
        track?.dispose();track=null
        source?.dispose();source=null
        surfaceHelper?.dispose();surfaceHelper=null
        latest.set(null)
        try{factory?.dispose()}catch(_:Throwable){}
        factory=null
        try{egl.release()}catch(_:Throwable){}
        started=false;activeViewerSession=null;offerPending=false;lastOfferSignal=null;sender=null;mediaSending=true
    }
}

private open class SdpObserverAdapter:SdpObserver{
    override fun onCreateSuccess(d:SessionDescription){}
    override fun onSetSuccess(){}
    override fun onCreateFailure(e:String){}
    override fun onSetFailure(e:String){}
}
