package com.beast.agent

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.BatteryManager
import android.os.Build
import android.provider.Settings
import com.beast.agent.proto.*
import io.grpc.ManagedChannel\nimport io.grpc.Status\nimport java.util.UUID
import io.grpc.okhttp.OkHttpChannelBuilder
import io.grpc.stub.ClientResponseObserver
import io.grpc.stub.ClientCallStreamObserver
import io.grpc.stub.StreamObserver
import org.json.JSONObject
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

class GrpcAgentClient(context: Context, private val host: String, private val port: Int, private val secure: Boolean) {
    val endpoint: String get() = host + ":" + port
    private val appContext = context.applicationContext
    private val deviceId = Settings.Secure.getString(appContext.contentResolver, Settings.Secure.ANDROID_ID) ?: "unknown-android"
    private val channel: ManagedChannel = OkHttpChannelBuilder.forAddress(host, port).apply {
        if (secure) useTransportSecurity() else usePlaintext()
    }.maxInboundMessageSize(8 * 1024 * 1024).keepAliveTime(20, TimeUnit.SECONDS).keepAliveTimeout(10, TimeUnit.SECONDS).keepAliveWithoutCalls(false).build()
    private val stub = DeviceServiceGrpc.newStub(channel)
    private var commandObserver: StreamObserver<AgentMessage>? = null
    private var disconnectedLatch: CountDownLatch? = null

    data class EnrollmentResult(val ok: Boolean, val error: String = "")

    private fun deviceName():String {
        val m=Build.MODEL?.trim().orEmpty()
        val maker=Build.MANUFACTURER?.trim().orEmpty()
        return listOf(maker,m).filter{it.isNotBlank()}.distinct().joinToString(" ").ifBlank{"Android Device"}
    }

    fun enroll(code: String): EnrollmentResult = try {
        val r = DeviceServiceGrpc.newBlockingStub(channel).withDeadlineAfter(5, TimeUnit.SECONDS).enroll(
            EnrollRequest.newBuilder().setDeviceId(deviceId).setName(deviceName())
                .setAgentVersion("0.5.6").addModules("core").addModules("camera")
                .setEnrollmentCode(code.trim().uppercase()).build()
        )
        EnrollmentResult(r.ok, r.error)
    } catch (e: Exception) { EnrollmentResult(false, e.message ?: "transport_error") }

    private fun recordTransport(event:String, detail:String="", t:Throwable?=null){
        val prefs=appContext.getSharedPreferences("beast",Context.MODE_PRIVATE)
        val now=System.currentTimeMillis()
        val status=t?.let{Status.fromThrowable(it)}?.code?.name ?: ""
        val cause=t?.cause?.let{it.javaClass.name+"":"+(it.message ?: "")} ?: ""
        val diag=JSONObject().put("event",event).put("detail",detail).put("at",now).put("attempt",streamAttemptId ?: "").put("streamStartedAt",streamStartedAt).put("pid",android.os.Process.myPid()).put("status",status).put("exception",t?.javaClass?.name ?: "").put("message",t?.message ?: "").put("cause",cause).toString()
        prefs.edit().putString("last_grpc_disconnect",event+if(detail.isNotBlank())":"+detail else "").putLong("last_grpc_disconnect_at",now).putString("last_grpc_diag",diag).apply()
        android.util.Log.i("BeastGrpc","TRANSPORT_DIAG "+diag)
    }
    fun connectCommandStream(onCommand: (String, String, ByteArray) -> Unit, onDisconnected: () -> Unit): CountDownLatch {
        val latch=CountDownLatch(1)
        disconnectedLatch=latch
        val responseObserver=object:ClientResponseObserver<AgentMessage,ServerMessage>{
            override fun beforeStart(requestStream:ClientCallStreamObserver<AgentMessage>){
                commandObserver=requestStream
                requestStream.setOnReadyHandler{
                    android.util.Log.i("BeastGrpc","STREAM_READY")
                    if(commandObserver===requestStream) sendHeartbeat()
                }
            }
            override fun onNext(message:ServerMessage){
                if(message.hasCommand()){
                    val c=message.command
                    onCommand(c.type,c.commandId,c.payloadJson.toByteArray())
                }
            }
            override fun onError(t:Throwable){
                val reason=t.message ?: t.javaClass.simpleName
                android.util.Log.e("BeastGrpc","STREAM_ERROR "+reason,t)
                appContext.getSharedPreferences("beast",Context.MODE_PRIVATE).edit()
                    .putString("last_grpc_disconnect","error:"+reason)
                    .putLong("last_grpc_disconnect_at",System.currentTimeMillis()).apply()
                commandObserver=null
                latch.countDown()
                onDisconnected()
            }
            override fun onCompleted(){
                android.util.Log.w("BeastGrpc","STREAM_COMPLETED")
                appContext.getSharedPreferences("beast",Context.MODE_PRIVATE).edit()
                    .putString("last_grpc_disconnect","completed")
                    .putLong("last_grpc_disconnect_at",System.currentTimeMillis()).apply()
                commandObserver=null
                latch.countDown()
                onDisconnected()
            }
        }
        stub.commandStream(responseObserver)
        return latch
    }

    fun sendHeartbeat() { android.util.Log.i("BeastGrpc","SEND_HEARTBEAT observer="+(commandObserver!=null))
        commandObserver?.let { observer -> synchronized(observer) { observer.onNext(AgentMessage.newBuilder().setDeviceId(deviceId).setHeartbeat(
            HeartbeatRequest.newBuilder().setDeviceId(deviceId).setAgentVersion("0.5.6")
                .addModules("core").addModules("camera").setUnixMs(System.currentTimeMillis()).build()
        ).build()) } }
    }

    fun sendDeviceInfo() {
        val cm=appContext.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val net=cm.activeNetwork
        val caps=net?.let{cm.getNetworkCapabilities(it)}
        val connected=caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true
        val validated=caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)==true
        val transport=when {
            caps?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)==true -> "Wi-Fi"
            caps?.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)==true -> "Mobile data"
            caps?.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)==true -> "Ethernet"
            caps?.hasTransport(NetworkCapabilities.TRANSPORT_VPN)==true -> "VPN"
            else -> "Offline"
        }
        val battery=(appContext.getSystemService(Context.BATTERY_SERVICE) as BatteryManager).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
        val payload=JSONObject().put("model",Build.MODEL).put("manufacturer",Build.MANUFACTURER).put("android",Build.VERSION.RELEASE).put("sdk",Build.VERSION.SDK_INT).put("network",transport).put("networkConnected",connected).put("networkValidated",validated).put("battery",battery).put("agentVersion","0.5.6").put("deviceOwner",BeastManagement.isDeviceOwner(appContext)).toString()
        sendEvent("device.info",payload.toByteArray())
    }

    fun sendCommandResult(commandId:String,ok:Boolean,payloadJson:ByteArray=ByteArray(0),error:String=""){
        commandObserver?.let { observer -> synchronized(observer) {
            observer.onNext(AgentMessage.newBuilder().setDeviceId(deviceId).setCommandResult(
                CommandResult.newBuilder().setCommandId(commandId).setOk(ok)
                    .setPayloadJson(com.google.protobuf.ByteString.copyFrom(payloadJson))
                    .setError(error).build()
            ).build())
        }}
    }

    fun sendEvent(type:String,payloadJson:ByteArray=ByteArray(0)){
        android.util.Log.i("BeastGrpc","SEND_EVENT "+type+" observer="+(commandObserver!=null))
        commandObserver?.let { observer -> synchronized(observer) {
            observer.onNext(AgentMessage.newBuilder().setDeviceId(deviceId).setEvent(
                Event.newBuilder().setType(type)
                    .setPayloadJson(com.google.protobuf.ByteString.copyFrom(payloadJson))
                    .setUnixMs(System.currentTimeMillis()).build()
            ).build())
        }}
    }

    fun sendCameraFrame(jpeg:ByteArray,width:Int,height:Int){
        if(jpeg.isNotEmpty() && System.currentTimeMillis()%3000<130)
            android.util.Log.i("BeastGrpc","SEND_FRAME "+jpeg.size+" observer="+(commandObserver!=null))
        commandObserver?.let { observer -> synchronized(observer) {
            observer.onNext(AgentMessage.newBuilder().setDeviceId(deviceId).setCameraFrame(
                CameraFrame.newBuilder().setDeviceId(deviceId)
                    .setJpeg(com.google.protobuf.ByteString.copyFrom(jpeg))
                    .setUnixMs(System.currentTimeMillis()).setWidth(width).setHeight(height).build()
            ).build())
        }}
    }

    fun close(reason:String="explicit_close"){ recordTransport("stream_close",reason); try{commandObserver?.onCompleted()}catch(t:Throwable){recordTransport("stream_close_error",reason,t)}; commandObserver=null; disconnectedLatch?.countDown(); disconnectedLatch=null; channel.shutdownNow() }
}
