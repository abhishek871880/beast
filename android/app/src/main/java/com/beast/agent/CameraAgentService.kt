package com.beast.agent

import android.Manifest
import android.app.*
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.IBinder
import org.json.JSONObject
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleService
import com.beast.agent.camera.CameraStreamer
import kotlinx.coroutines.*
import java.util.concurrent.TimeUnit

class CameraAgentService: LifecycleService() {
    private val scope=CoroutineScope(SupervisorJob()+Dispatchers.IO)
    private var client:GrpcAgentClient?=null
    private var camera:CameraStreamer?=null
    private var webRtc:com.beast.agent.camera.WebRtcCameraStreamer?=null
    private var commandJob:Job?=null
    private var runningCamera=false
    private var cameraWatchJob:Job?=null
    private var pendingStartCommand:String?=null
    @Volatile private var cameraFgsPrepared=false
    @Volatile private var activityVisible=false

    companion object {
        const val ACTION_START_SERVICE="com.beast.agent.START_SERVICE"
        const val ACTION_CONFIRM_CAMERA="com.beast.agent.CONFIRM_CAMERA"
        const val ACTION_DENY_CAMERA="com.beast.agent.DENY_CAMERA"
        const val ACTION_REFRESH_STATUS="com.beast.agent.REFRESH_STATUS"
        const val ACTION_TEST_CAMERA="com.beast.agent.TEST_CAMERA"
        const val ACTION_TEST_NOTIFICATION="com.beast.agent.TEST_NOTIFICATION"
        const val ACTION_PREPARE_CAMERA_FGS="com.beast.agent.PREPARE_CAMERA_FGS"
        const val ACTION_ACTIVITY_VISIBLE="com.beast.agent.ACTIVITY_VISIBLE"
        const val ACTION_ACTIVITY_HIDDEN="com.beast.agent.ACTIVITY_HIDDEN"
        const val EXTRA_COMMAND_ID="command_id"
        const val EXTRA_NOTIFICATION_TAP="notification_tap"
        const val CHANNEL="beast_agent"
        const val NOTIFY_ID=4101
        const val CAMERA_REQUEST_NOTIFICATION_ID=4102
        const val EXTRA_CAMERA_NOTIFICATION_COMMAND_ID="beast_camera_command_id"
        private const val HOST=BeastServerConfig.HOST
        private const val PORT=BeastServerConfig.PORT
    }
    override fun onCreate(){
        super.onCreate()
        val servicePrefs=getSharedPreferences("beast",MODE_PRIVATE)
        val previousPid=servicePrefs.getInt("service_pid",-1)
        if(previousPid>0 && previousPid!=android.os.Process.myPid()){
            servicePrefs.edit().putString("last_service_event","process_recreated_previous_pid="+previousPid).putLong("last_service_event_at",System.currentTimeMillis()).apply()
            android.util.Log.w("BeastAgent","PROCESS_RECREATED previousPid="+previousPid+" currentPid="+android.os.Process.myPid())
        }
        cameraFgsPrepared=false
        servicePrefs.edit().putLong("service_started_at",System.currentTimeMillis()).putInt("service_pid",android.os.Process.myPid()).putBoolean("camera_fgs_prepared",false).apply()
        android.util.Log.i("BeastAgent","SERVICE_CREATE")
        createChannel()
        BeastManagement.provision(this)
        startAgentForeground()
        // Do not promote to CAMERA FGS during service creation. Android 14+ treats
        // CAMERA as a while-in-use FGS type; the notification interaction is the
        // explicit user action that will trigger camera-FGS promotion.
        connect()
    }

    private fun startAgentForeground(includeCamera:Boolean=false){
        val n=baseNotification(if(includeCamera)"Beast Camera active • Live streaming" else "Beast Agent active • Connected")
        if(Build.VERSION.SDK_INT>=29){
            // One long-lived CONTROL foreground service. On Android 14+ the
            // control/reconnect workload uses SPECIAL_USE; CAMERA is added only
            // while the approved camera capability is prepared.
            var type=if(Build.VERSION.SDK_INT>=34){
                android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
            }else{
                android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
            }
            if(includeCamera && Build.VERSION.SDK_INT>=29){
                type = type or android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_CAMERA
            }
            android.util.Log.i("BeastFGS","FGS type control=" + type + " includeCamera=" + includeCamera)
            ServiceCompat.startForeground(this,NOTIFY_ID,n,type)
        } else startForeground(NOTIFY_ID,n)
    }

    override fun onStartCommand(intent:Intent?,flags:Int,startId:Int):Int{
        when(intent?.action){
            ACTION_CONFIRM_CAMERA->intent.getStringExtra(EXTRA_COMMAND_ID)?.let{approve(it,intent.getBooleanExtra(EXTRA_NOTIFICATION_TAP,false))}
            ACTION_DENY_CAMERA->intent.getStringExtra(EXTRA_COMMAND_ID)?.let{deny(it)}
            ACTION_REFRESH_STATUS->client?.let{sendCameraPermission(it)}
            ACTION_PREPARE_CAMERA_FGS->prepareCameraForeground()
            ACTION_ACTIVITY_VISIBLE->{
                activityVisible=true
                android.util.Log.i("BeastFGS","ACTIVITY_VISIBLE")
                prepareCameraForegroundIfNeeded()
            }
            ACTION_ACTIVITY_HIDDEN->{
                activityVisible=false
                android.util.Log.i("BeastFGS","ACTIVITY_HIDDEN")
            }
            ACTION_TEST_NOTIFICATION->{
                requestCamera("TEST_NOTIFICATION", "{}".toByteArray())
            }
            ACTION_TEST_CAMERA->{
                android.util.Log.i("BeastCamera","TEST_CAMERA received")
                if(ContextCompat.checkSelfPermission(this,Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED) startCamera("back",null) else android.util.Log.e("BeastCamera","TEST_CAMERA permission denied")
            }
        }
        return START_STICKY
    }

    private fun prepareCameraForegroundIfNeeded(){
        if(activityVisible && !cameraFgsPrepared && ContextCompat.checkSelfPermission(this,Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED){
            prepareCameraForeground()
        }
    }

    private fun prepareCameraForeground(){
        if(ContextCompat.checkSelfPermission(this,Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED){
            android.util.Log.w("BeastFGS","CAMERA_FGS_PREPARE_SKIPPED permission_missing")
            return
        }
        try{
            startAgentForeground(true)
            cameraFgsPrepared=true
            getSharedPreferences("beast",MODE_PRIVATE).edit()
                .putBoolean("camera_fgs_prepared",true)
                .putLong("camera_fgs_prepared_at",System.currentTimeMillis()).apply()
            // Publish the new readiness state immediately so the panel's diagnostics
            // reflect the actual post-recreation service state.
            client?.let { sendDeviceInfo(it) }
            updateNotification("Beast Camera ready • camera inactive")
            android.util.Log.i("BeastFGS","CAMERA_FGS_PREPARED")
        }catch(t:Throwable){
            cameraFgsPrepared=false
            getSharedPreferences("beast",MODE_PRIVATE).edit()
                .putBoolean("camera_fgs_prepared",false)
                .putString("last_camera_fgs_error",t.javaClass.name+":"+ (t.message ?: ""))
                .putLong("last_camera_fgs_error_at",System.currentTimeMillis()).apply()
            android.util.Log.e("BeastFGS","CAMERA_FGS_PREPARE_FAILED",t)
        }
    }

    override fun onTaskRemoved(rootIntent:Intent?) {
        // Keep the started foreground service independent of the Activity task.
        // stopWithTask=false + START_STICKY lets Android retain/recreate this service
        // without attempting a new camera-FGS launch from the background.
        android.util.Log.w("BeastAgent","TASK_REMOVED_SERVICE_RETAINED")
        super.onTaskRemoved(rootIntent)
    }

    private fun connect(){
        commandJob?.cancel()
        // The service is the real long-lived transport owner. Do not rely on
        // MainActivity having run after an APK update; always enforce the
        // canonical endpoint before opening the stream.
        getSharedPreferences("beast",MODE_PRIVATE).edit()
            .putString("server_host",BeastServerConfig.HOST)
            .putInt("server_port",BeastServerConfig.PORT)
            .putBoolean("server_tls",BeastServerConfig.TLS)
            .putInt("server_endpoint_version",BeastServerConfig.CONFIG_VERSION)
            .apply()
        commandJob=scope.launch{
            var backoff=1000L
            while(isActive){
                var c:GrpcAgentClient?=null
                try{
                    val prefs=getSharedPreferences("beast",MODE_PRIVATE)
                    val connectHost=prefs.getString("server_host",HOST) ?: HOST
                    val connectPort=prefs.getInt("server_port",PORT)
                    val connectTls=prefs.getBoolean("server_tls",false)
                    android.util.Log.i("BeastGrpc","CONNECT "+connectHost+":"+connectPort+" tls="+connectTls+" lastDisconnect="+(prefs.getString("last_grpc_disconnect","none") ?: "none"))
                    c=GrpcAgentClient(this@CameraAgentService,connectHost,connectPort,connectTls)
                    client=c
                    val disconnected=c.connectCommandStream({type,id,payload->
                        when(type){
                            "CAMERA_REQUEST_PREPARE"->requestCamera(id,payload)
                            "CAMERA_REQUEST_START"->requestCamera(id,payload)
                            "CAMERA_REQUEST_STOP"->stopCamera(id)
                            "CAMERA_SNAPSHOT"->snapshot(id)
                            "CAMERA_STATUS"->status(id)
                            "WEBRTC_SIGNAL"->handleWebRtcSignal(payload)
                            else->client?.sendCommandResult(id,true)
                        }
                    },{})
                    backoff=1000L
                    android.util.Log.i("BeastGrpc","STREAM_CONNECTED")
                    getSharedPreferences("beast",MODE_PRIVATE).edit()
                        .putString("last_grpc_disconnect","connected")
                        .putLong("last_grpc_connected_at",System.currentTimeMillis()).apply()
                    sendDeviceInfo(c)
                    sendCameraPermission(c)
                    while(!disconnected.await(10,TimeUnit.SECONDS)){
                        c.sendHeartbeat()
                        sendDeviceInfo(c)
                    }
                    throw IllegalStateException("stream disconnected")
                }catch(t:Exception){
                    android.util.Log.e("BeastGrpc","CONNECT_FAILED "+(t.message ?: t.javaClass.simpleName),t)
                    c?.close()
                    if(isActive)delay(backoff)
                    backoff=minOf(backoff*2,30000L)
                }
            }
        }
    }

    private fun sendDeviceInfo(c:GrpcAgentClient){try{c.sendDeviceInfo()}catch(_:Exception){}}
    private fun requestCamera(commandId:String,payload:ByteArray){
        val facing=try{JSONObject(String(payload)).optString("facing","back")}catch(_:Throwable){"back"}
        val cameraGranted=ContextCompat.checkSelfPermission(this,Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED
        val deviceOwner=BeastManagement.isDeviceOwner(this)
        val deviceAdmin=BeastManagement.isDeviceAdmin(this)
        val consent=getSharedPreferences("beast",MODE_PRIVATE).getBoolean("camera_remote_consent",false)
        // A previously granted explicit remote-camera consent allows an already-running
        // managed agent service to accept an administrator-approved request while the
        // Activity is backgrounded. Device Owner keeps the existing managed behavior;
        // active Device Admin uses the same tested FGS lifecycle path. Without consent,
        // keep the normal notification/user-review path.
        // Background camera requests intentionally wait for the notification tap.
        // Existing remote consent satisfies the camera-consent prerequisite but does
        // not bypass the notification interaction.
        if(cameraGranted && consent){
            android.util.Log.i("BeastCamera","BACKGROUND_NOTIFICATION_REQUIRED owner="+deviceOwner+" admin="+deviceAdmin+" consent="+consent)
        }
        getSharedPreferences("beast",MODE_PRIVATE).edit()
            .putString("pending_camera_command",commandId)
            .putString("pending_camera_facing",facing).apply()
        // The notification itself is the approval surface for background requests.
        // Keep the Activity fallback only for the already-visible UI path.
        val open=Intent(this,CameraApprovalActivity::class.java).apply{
            flags=Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra(EXTRA_COMMAND_ID,commandId)
            putExtra(EXTRA_NOTIFICATION_TAP,true)
        }
        val visible=getSharedPreferences("beast",MODE_PRIVATE).getBoolean("app_visible",false)
        if(visible){
            // If the user has already granted Beast's explicit remote-camera consent,
            // start directly. This avoids depending on a SINGLE_TOP Activity intent
            // being delivered to an already-visible MainActivity.
            val consent=getSharedPreferences("beast",MODE_PRIVATE).getBoolean("camera_remote_consent",false)
            if(consent && ContextCompat.checkSelfPermission(this,Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED){
                approve(commandId)
            }else{
                startActivity(open)
            }
            return
        }
        // The notification itself is the explicit user interaction point.
        // It goes directly to the already-running agent service; MainActivity is not opened.
        val cameraIntent=Intent(this,CameraAgentService::class.java).apply {
            action=ACTION_CONFIRM_CAMERA
            putExtra(EXTRA_COMMAND_ID,commandId)
            putExtra(EXTRA_NOTIFICATION_TAP,true)
        }
        val requestCode=(commandId.hashCode() and 0x7fffffff)
        val pi=if(Build.VERSION.SDK_INT>=26){
            PendingIntent.getForegroundService(this,requestCode,cameraIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        }else{
            PendingIntent.getService(this,requestCode,cameraIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        }
        val n=NotificationCompat.Builder(this,CHANNEL)
            .setSmallIcon(android.R.drawable.ic_menu_camera)
            .setContentTitle("Camera session requested")
            .setContentText("Tap to start the approved camera session.")
            .setPriority(NotificationCompat.PRIORITY_HIGH).setAutoCancel(true).setContentIntent(pi)
            .setExtras(android.os.Bundle().apply {
                putString(EXTRA_CAMERA_NOTIFICATION_COMMAND_ID,commandId)
                putString("beast_notification_type","camera_request")
            })
            .build()
        getSystemService(NotificationManager::class.java).notify(CAMERA_REQUEST_NOTIFICATION_ID,n)
    }

    private fun approve(commandId:String,notificationTap:Boolean=false){
        val p=getSharedPreferences("beast",MODE_PRIVATE)
        val pendingCommand=p.getString("pending_camera_command",null)
        if(pendingCommand != commandId){
            android.util.Log.w("BeastCamera","STALE_CAMERA_APPROVAL commandId="+commandId+" pending="+pendingCommand)
            return
        }
        val facing=p.getString("pending_camera_facing","back") ?: "back"
        p.edit().remove("pending_camera_command").remove("pending_camera_facing").apply()
        getSystemService(NotificationManager::class.java).cancel(CAMERA_REQUEST_NOTIFICATION_ID)
        if(ContextCompat.checkSelfPermission(this,Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED){
            client?.sendCommandResult(commandId,false,error="camera_permission_denied")
            return
        }
        // A process recreation clears the prepared-camera state. If Beast is visibly
        // open, prepare the CAMERA FGS synchronously before touching WebRTC. This closes
        // the old fire-and-forget race where CONFIRM_CAMERA could reach startWebRtc()
        // before ACTION_PREPARE_CAMERA_FGS had completed.
        val remoteConsent=p.getBoolean("camera_remote_consent",false)
        val explicitNotificationTap=notificationTap
        // This service is already a running foreground service. Do not require the
        // Activity to be visible: promote the existing service to CAMERA FGS here.
        // Android permits additional FGS types to be added with another startForeground()
        // call, provided the type is declared and its runtime prerequisites are met.
        if(!cameraFgsPrepared){
            if(!remoteConsent && !explicitNotificationTap){
                android.util.Log.w("BeastFGS","CAMERA_COMMAND_REJECTED_NO_REMOTE_CONSENT")
                client?.sendCommandResult(commandId,false,error="camera_remote_consent_required")
                sendCameraError(IllegalStateException("camera_remote_consent_required"))
                return
            }
            android.util.Log.i("BeastFGS","PROMOTE_EXISTING_CONTROL_FGS_TO_CAMERA visible="+activityVisible+" notificationTap="+explicitNotificationTap)
            prepareCameraForeground()
        }
        if(!cameraFgsPrepared){
            android.util.Log.w("BeastFGS","CAMERA_COMMAND_REJECTED_CAMERA_FGS_PROMOTION_FAILED")
            client?.sendCommandResult(commandId,false,error="camera_fgs_promotion_failed")
            sendCameraError(IllegalStateException("camera_fgs_promotion_failed"))
            return
        }
        startWebRtc(facing,commandId)
    }

    private fun deny(commandId:String){
        val p=getSharedPreferences("beast",MODE_PRIVATE)
        if(p.getString("pending_camera_command",null) != commandId) return
        p.edit().remove("pending_camera_command").remove("pending_camera_facing").apply()
        getSystemService(NotificationManager::class.java).cancel(CAMERA_REQUEST_NOTIFICATION_ID)
        client?.sendCommandResult(commandId,false,error="user_denied")
    }
    private fun startCamera(facing:String,commandId:String?=null){
        if(runningCamera)camera?.stop()
        if(ContextCompat.checkSelfPermission(this,Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED){
            commandId?.let{client?.sendCommandResult(it,false,error="camera_permission_denied")}
            return
        }
        try{
            startAgentForeground(true)
        }catch(t:Throwable){
            runningCamera=false
            commandId?.let{client?.sendCommandResult(it,false,error="camera_foreground_failed: "+(t.message ?: t.javaClass.simpleName))}
            sendCameraError(t)
            return
        }
        camera?.stop()
        pendingStartCommand=commandId
        cameraWatchJob?.cancel()
        camera=CameraStreamer(this,this,null,facing,
            {jpeg,w,h->
                if(!runningCamera){
                    runningCamera=true
                    updateNotification("Beast Camera active • "+if(facing.equals("front",true))"Front camera" else "Back camera")
                    pendingStartCommand?.let{client?.sendCommandResult(it,true,"""{"captured":true,"camera":"started","first_frame":true}""".toByteArray())}
                    pendingStartCommand=null
                }
                try{client?.sendCameraFrame(jpeg,w,h)}catch(_:Throwable){}
            },
            {
                updateNotification("Beast Camera starting…")
                cameraWatchJob=scope.launch{
                    delay(5000)
                    if(!runningCamera){
                        val e=IllegalStateException("Camera opened but no frames were received within 5 seconds")
                        val id=pendingStartCommand
                        pendingStartCommand=null
                        camera?.stop();camera=null
                        try{startAgentForeground(false)}catch(_:Throwable){}
                        updateNotification("Beast Agent active • Camera failed")
                        id?.let{client?.sendCommandResult(it,false,error="camera_no_frames")}
                        sendCameraError(e)
                    }
                }
            },
            {t->
                cameraWatchJob?.cancel()
                runningCamera=false
                camera=null
                val id=pendingStartCommand
                pendingStartCommand=null
                try{startAgentForeground(false)}catch(_:Throwable){}
                updateNotification("Beast Agent active • Camera failed")
                id?.let{client?.sendCommandResult(it,false,error="camera_start_failed: "+(t.message ?: t.javaClass.simpleName))}
                sendCameraError(t)
            }
        )
        camera?.start()
    }

    private fun startWebRtc(facing:String,commandId:String?=null){
        if(webRtc!=null){
            android.util.Log.i("BeastWebRTC","SESSION_ALREADY_PREPARED")
            if(runningCamera){
                commandId?.let{client?.sendCommandResult(it,true,"""{"captured":true,"camera":"webrtc","already_prepared":true}""".toByteArray())}
            }
            return
        }
        if(!cameraFgsPrepared){
            android.util.Log.w("BeastFGS","CAMERA_START_REQUIRES_PREPARED_FGS")
            commandId?.let{client?.sendCommandResult(it,false,error="camera_background_fgs_not_prepared")}
            sendCameraError(IllegalStateException("camera_background_fgs_not_prepared"))
            return
        }
        runningCamera=false
        webRtc=com.beast.agent.camera.WebRtcCameraStreamer(
            this,facing,
            {signal->client?.sendEvent("webrtc.signal",signal.toByteArray())},
            {state->
                android.util.Log.i("BeastWebRTC","STATE "+state)
                if(state=="first_frame"){
                    runningCamera=true
                    updateNotification("Beast Camera active • WebRTC live")
                    commandId?.let{client?.sendCommandResult(it,true,"""{"captured":true,"camera":"webrtc","first_frame":true}""".toByteArray())}
                    client?.sendEvent("camera.webrtc.ready","""{"facing":"$facing","width":1280,"height":720,"fps":30}""".toByteArray())
                }
                if(state.startsWith("camera_switched:")){
                    val switched=state.substringAfter("camera_switched:")
                    client?.sendEvent("camera.webrtc.camera_switched","""{"facing":"$switched","width":1280,"height":720,"fps":30}""".toByteArray())
                }
                if(state=="media_on"||state=="media_off"){
                    val enabled=state=="media_on"
                    client?.sendEvent("camera.webrtc.media_state","""{"enabled":$enabled}""".toByteArray())
                }
                if(state.startsWith("error:")||state=="camera_disconnected"){
                    runningCamera=false
                    sendCameraError(IllegalStateException(state))
                }
            },
            {jpeg,w,h->try{client?.sendCameraFrame(jpeg,w,h)}catch(_:Throwable){}}
        )
        webRtc?.start()
    }

    private fun handleWebRtcSignal(payload:ByteArray){
        try{
            val raw=String(payload);val j=JSONObject(raw)
            val signal=if(j.has("signal"))j.optJSONObject("signal")?.toString()?:raw else raw
            if(j.optString("type")=="switch_camera"){
                val facing=j.optString("facing","back")
                val ok=webRtc?.switchCamera(facing)==true
                if(!ok)sendCameraError(IllegalStateException("camera_switch_failed"))
            }else{
                webRtc?.handleSignal(signal)
                client?.sendCommandResult("webrtc-signal",true)
            }
        }catch(t:Throwable){sendCameraError(t)}
    }

    private fun sendCameraError(t:Throwable){
        val payload=JSONObject().put("message",t.message ?: t.javaClass.simpleName).toString()
        client?.sendEvent("camera.error",payload.toByteArray())
    }

    private fun stopCamera(commandId:String?=null){
        // Camera shutdown must never be the shutdown of the long-lived Beast agent.
        // First release WebRTC/camera resources, then explicitly return the service
        // to its non-camera control FGS state. Keeping CAMERA as an active FGS type
        // after the camera is gone can trigger OEM/Android lifecycle cleanup.
        try{webRtc?.stop()}catch(t:Throwable){android.util.Log.e("BeastWebRTC","STOP_FAILED",t)}
        webRtc=null
        try{camera?.stop()}catch(t:Throwable){android.util.Log.e("BeastCamera","STOP_FAILED",t)}
        camera=null
        runningCamera=false
        // IMPORTANT: do not downgrade the long-lived service after a camera session.
        // The CAMERA FGS capability was prepared while the app was visible and must
        // remain available for the next remote request. Stopping WebRTC/camera releases
        // the hardware; it does not need to remove the CAMERA service type.
        if(cameraFgsPrepared){
            updateNotification("Beast Agent active • Camera capability ready")
        }else{
            updateNotification("Beast Agent active • Connected")
        }
        client?.sendEvent("camera.webrtc.stopped",ByteArray(0))
        commandId?.let{client?.sendCommandResult(it,true)}
    }
    private fun snapshot(commandId:String){
        if(!runningCamera){client?.sendCommandResult(commandId,false,error="camera_not_active");return}
        val ok=webRtc?.snapshot()==true
        client?.sendCommandResult(commandId,ok,"""{"captured":$ok,"source":"webrtc"}""".toByteArray(),if(ok)"" else "snapshot_frame_unavailable")
    }

    private fun status(commandId:String){
        val granted=ContextCompat.checkSelfPermission(this,Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED
        val payload="""{"module":"camera","active":$runningCamera,"permission":$granted,"permission_persistent":true}"""
        client?.sendCommandResult(commandId,true,payload.toByteArray())
    }

    private fun sendCameraPermission(c:GrpcAgentClient){
        if(cameraFgsPrepared){
            android.util.Log.i("BeastFGS","CAMERA_FGS_READY_FOR_BACKGROUND_CAMERA")
        }
        val granted=ContextCompat.checkSelfPermission(this,Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED
        c.sendEvent("camera.permission", """{"module":"camera","permission":$granted}""".toByteArray())
    }

    private fun updateNotification(text:String){
        getSystemService(NotificationManager::class.java).notify(NOTIFY_ID,baseNotification(text))
    }

    private fun baseNotification(text:String)=NotificationCompat.Builder(this,CHANNEL)
        .setSmallIcon(android.R.drawable.ic_menu_camera)
        .setContentTitle("Beast Agent")
        .setContentText(text)
        .setOngoing(true)
        .setPriority(NotificationCompat.PRIORITY_LOW).build()

    private fun createChannel(){
        if(Build.VERSION.SDK_INT>=26)getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel(CHANNEL,"Beast Agent",NotificationManager.IMPORTANCE_LOW)
        )
    }

    override fun onDestroy(){
        android.util.Log.w("BeastAgent","SERVICE_DESTROY")
        getSharedPreferences("beast",MODE_PRIVATE).edit().putString("last_service_event","destroyed").putLong("last_service_event_at",System.currentTimeMillis()).apply()
        webRtc?.stop();webRtc=null
        camera?.stop();camera=null;commandJob?.cancel();client?.close();scope.cancel();super.onDestroy()
    }

    override fun onBind(intent:Intent):IBinder?=super.onBind(intent)
}