package com.beast.agent

import android.Manifest
import android.app.AlertDialog
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.widget.*
import androidx.activity.ComponentActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import kotlinx.coroutines.*

class MainActivity : ComponentActivity() {
    private lateinit var status:TextView
    private lateinit var detail:TextView
    private lateinit var codeInput:EditText
    private lateinit var enrollButton:Button
    private lateinit var scanButton:Button
    private lateinit var permissionButton:Button
    private var client:GrpcAgentClient?=null
    private var connectionJob:kotlinx.coroutines.Job?=null
    private var enrolled=false
    private var pendingPermissionCommand:String?=null
    private lateinit var backgroundButton:Button
    private lateinit var backgroundStatus:TextView

    companion object {
        private const val CAMERA_PERMISSION=1001
        private const val CAMERA_REMOTE_CONSENT="camera_remote_consent"
        private const val SERVER_HOST=BeastServerConfig.HOST
        private const val SERVER_PORT=BeastServerConfig.PORT
        private const val SERVER_TLS=BeastServerConfig.TLS
    }

    override fun onCreate(state:Bundle?) {
        super.onCreate(state)
        val prefs=getSharedPreferences("beast",MODE_PRIVATE)
        enrolled=prefs.getBoolean("enrolled",false)
        migrateServerEndpoint(prefs)
        BeastManagement.provision(this)
        buildUi()
        if(intent.getBooleanExtra("beast_test_grpc",false)) {
            kotlinx.coroutines.CoroutineScope(kotlinx.coroutines.Dispatchers.IO).launch {
                val t=GrpcAgentClient(this@MainActivity,BeastServerConfig.HOST,BeastServerConfig.PORT,BeastServerConfig.TLS)
                val r=t.enroll("TEST")
                android.util.Log.i("BeastGrpc","ENROLL_TEST ok="+r.ok+" error="+r.error)
                t.close()
            }
        }
        if(intent.getBooleanExtra("beast_test_camera",false)) {
            getSharedPreferences("beast",MODE_PRIVATE).edit().putString("server_host",BeastServerConfig.HOST).putInt("server_port",BeastServerConfig.PORT).putBoolean("server_tls",BeastServerConfig.TLS).putInt("server_endpoint_version",BeastServerConfig.CONFIG_VERSION).apply()
            ContextCompat.startForegroundService(this, Intent(this,CameraAgentService::class.java).setAction(CameraAgentService.ACTION_TEST_CAMERA))
        }
        // Start the Beast control FGS exactly from the first app launch.
        // The service is the long-lived owner of the gRPC transport; Activity
        // lifecycle callbacks must not repeatedly start/poke the service.
        startAgentServiceOnce()
        if(enrolled) {
            promptBatteryReliabilityIfNeeded()
            if(!BeastManagement.isDeviceOwner(this) && !hasCameraPermission() && !getSharedPreferences("beast",MODE_PRIVATE).getBoolean("camera_permission_prompted",false)){
                getSharedPreferences("beast",MODE_PRIVATE).edit().putBoolean("camera_permission_prompted",true).apply()
                requestCameraPermission()
            }
        } else postStatus("Ready to enroll","Enter the one-time code provided by your administrator")
    }

    private fun requestBatteryExemption(){
        if(Build.VERSION.SDK_INT<23)return
        val pm=getSystemService(POWER_SERVICE) as PowerManager
        if(pm.isIgnoringBatteryOptimizations(packageName))return
        try{
            startActivity(Intent(android.provider.Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS)
                .setData(Uri.parse("package:$packageName")))
        }catch(t:Throwable){
            try{startActivity(Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))}
            catch(_:Throwable){}
        }
    }

    private fun promptBatteryReliabilityIfNeeded(){
        if(Build.VERSION.SDK_INT<23)return
        val pm=getSystemService(POWER_SERVICE) as PowerManager
        if(pm.isIgnoringBatteryOptimizations(packageName))return
        val prefs=getSharedPreferences("beast",MODE_PRIVATE)
        if(prefs.getBoolean("battery_reliability_prompted",false))return
        prefs.edit().putBoolean("battery_reliability_prompted",true).apply()
        AlertDialog.Builder(this)
            .setTitle("Keep Beast connected")
            .setMessage("Android battery restrictions can stop background services on some phones. Allow Beast to run without Android battery optimization so the Beast control connection can remain available when this screen is closed?")
            .setNegativeButton("Later",null)
            .setPositiveButton("Allow"){_,_->requestBatteryExemption()}
            .show()
    }

    private fun migrateServerEndpoint(prefs:android.content.SharedPreferences){
        val current=prefs.getInt("server_endpoint_version",0)
        if(current!=BeastServerConfig.CONFIG_VERSION){
            prefs.edit().putString("server_host",BeastServerConfig.HOST).putInt("server_port",BeastServerConfig.PORT).putBoolean("server_tls",BeastServerConfig.TLS).putInt("server_endpoint_version",BeastServerConfig.CONFIG_VERSION).apply()
            android.util.Log.i("BeastGrpc","SERVER_ENDPOINT_MIGRATED v"+current+" -> v"+BeastServerConfig.CONFIG_VERSION+" "+BeastServerConfig.HOST+":"+BeastServerConfig.PORT)
        }
    }

    private fun buildUi(){
        val root=LinearLayout(this).apply{
            orientation=LinearLayout.VERTICAL;setPadding(18,22,18,24);setBackgroundColor(Color.rgb(7,9,12))
        }
        val scroll=ScrollView(this)
        val body=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL}
        val title=TextView(this).apply{text="Beast Agent";textSize=30f;setTextColor(Color.WHITE);typeface=Typeface.DEFAULT_BOLD}
        body.addView(title,lp())
        status=TextView(this).apply{textSize=19f;setTextColor(Color.WHITE);setPadding(0,8,0,2)}
        body.addView(status,lp())
        detail=TextView(this).apply{textSize=14f;setTextColor(Color.LTGRAY);setPadding(0,0,0,14)}
        body.addView(detail,lp())

        body.addView(sectionTitle("DEVICE"))
        val info=TextView(this).apply{
            text="Model   ${Build.MANUFACTURER} ${Build.MODEL}\nAndroid  ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})\nNetwork  ${networkLabel()}"
            textSize=15f;setTextColor(Color.WHITE);setPadding(16,16,16,16);background=box()
        }
        body.addView(info,lp(8))
        val adminButton=Button(this).apply{
            text=if(BeastManagement.isDeviceAdmin(this@MainActivity))"Device Admin enabled" else "ENABLE DEVICE ADMIN"
            isEnabled=!BeastManagement.isDeviceAdmin(this@MainActivity)
            setOnClickListener{enableDeviceAdmin()}
        }
        body.addView(adminButton,lp(8))
        val adminNote=TextView(this).apply{
            text="Optional Android Device Admin enrollment for the background-camera FGS experiment. This does not make Beast Device Owner and does not require a factory reset."
            textSize=13f;setTextColor(Color.LTGRAY);setPadding(16,12,16,12);background=box()
        }
        body.addView(adminNote,lp(4))

        body.addView(sectionTitle("CAMERA MODULE"))
        permissionButton=Button(this).apply{
            text=if(hasCameraPermission())"Camera access granted" else "Grant camera access"
            isEnabled=!hasCameraPermission();setOnClickListener{requestCameraPermission()}
        }
        body.addView(permissionButton,lp(8))
        val cameraNote=TextView(this).apply{
            text=if(BeastManagement.isDeviceOwner(this@MainActivity)) "Managed device: camera access is provisioned once. Administrator camera commands can start the camera without reopening this app." else "Camera access is requested once, then administrator requests use the Android-approved camera service flow."
            textSize=13f;setTextColor(Color.LTGRAY);setPadding(16,12,16,12);background=box()
        }
        body.addView(cameraNote,lp(4))
        backgroundStatus=TextView(this).apply{
            textSize=13f;setTextColor(Color.WHITE);setPadding(16,14,16,14);background=box()
        }
        body.addView(backgroundStatus,lp(8))
        backgroundButton=Button(this).apply{
            text="OPEN OEM BACKGROUND CONTROLS"
            isEnabled=enrolled
            setOnClickListener{openBackgroundManagement()}
        }
        body.addView(backgroundButton,lp(4))
        val refreshBackground=Button(this).apply{
            text="REFRESH RELIABILITY STATUS"
            isEnabled=enrolled
            setOnClickListener{refreshBackgroundStatus()}
        }
        body.addView(refreshBackground,lp(4))
        val reliabilityNote=TextView(this).apply{
            text="Beast uses the Android foreground-service transport plus an OEM adapter. On TECNO/Transsion this opens detected Auto-start/Phone Master controls; no hidden or privileged OEM toggle is attempted. Complete the controls shown by your phone once, then close Beast UI and verify the panel stays Online."
            textSize=13f;setTextColor(Color.LTGRAY);setPadding(16,12,16,12);background=box()
        }
        body.addView(reliabilityNote,lp(4))
        body.addView(sectionTitle("ENROLLMENT"))
        codeInput=EditText(this).apply{
            hint="One-time enrollment code";setSingleLine(true);setTextColor(Color.WHITE);setHintTextColor(Color.GRAY)
            setPadding(16,12,16,12);isEnabled=!enrolled;background=box()
        }
        body.addView(codeInput,lp(8))
        scanButton=Button(this).apply{text="SCAN ENROLLMENT QR";isEnabled=!enrolled;setOnClickListener{startActivity(Intent(this@MainActivity,QrScannerActivity::class.java))}}
        body.addView(scanButton,lp(4))
        enrollButton=Button(this).apply{text=if(enrolled)"DEVICE ENROLLED" else "ENROLL THIS DEVICE";isEnabled=!enrolled;setOnClickListener{enrollAndConnect()}}
        body.addView(enrollButton,lp(4))
        scroll.addView(body);root.addView(scroll,LinearLayout.LayoutParams(-1,0,1f));setContentView(root)
    }

    private fun sectionTitle(t:String)=TextView(this).apply{text=t;textSize=12f;setTextColor(Color.rgb(120,150,220));typeface=Typeface.DEFAULT_BOLD;setPadding(2,18,2,5)}
    private fun lp(top:Int=0)=LinearLayout.LayoutParams(-1,-2).apply{setMargins(0,top,0,0)}
    private fun box()=android.graphics.drawable.GradientDrawable().apply{setColor(Color.rgb(17,21,26));cornerRadius=16f;setStroke(1,Color.rgb(45,52,64))}

    override fun onNewIntent(intent:Intent){
        super.onNewIntent(intent)
        setIntent(intent)
        android.util.Log.i("BeastCamera","CAMERA_REQUEST_INTENT_DELIVERED")
        handlePendingCameraRequest()
    }

    override fun onStart(){
        super.onStart()
        getSharedPreferences("beast",MODE_PRIVATE).edit().putBoolean("app_visible",true).apply()
        if(enrolled){
            try{
                ContextCompat.startForegroundService(
                    this,
                    Intent(this,CameraAgentService::class.java).setAction(CameraAgentService.ACTION_ACTIVITY_VISIBLE)
                )
            }catch(t:Throwable){ android.util.Log.e("BeastFGS","ACTIVITY_VISIBLE_SIGNAL_FAILED",t) }
        }
    }

    override fun onResume(){
        super.onResume()
        getSharedPreferences("beast",MODE_PRIVATE).edit().putBoolean("app_visible",true).apply()
        handlePendingCameraRequest()
        if(!enrolled){
            val clip=getSystemService(CLIPBOARD_SERVICE) as android.content.ClipboardManager
            val value=clip.primaryClip?.getItemAt(0)?.coerceToText(this)?.toString()?.trim().orEmpty()
            if(value.length in 6..32 && value.matches(Regex("[A-Fa-f0-9]+"))) codeInput.setText(value.uppercase())
        }
        updatePermissionUi()
        refreshBackgroundStatus()
        prepareCameraFgsIfPossible()
    }
    private fun prepareCameraFgsIfPossible(){
        if(!enrolled || !hasCameraPermission())return
        try{
            ContextCompat.startForegroundService(
                this,
                Intent(this,CameraAgentService::class.java).setAction(CameraAgentService.ACTION_PREPARE_CAMERA_FGS)
            )
            postStatus("Agent service running","Camera background capability prepared while Beast is visible")
        }catch(t:Throwable){
            android.util.Log.e("BeastFGS","PREPARE_CAMERA_FGS_REQUEST_FAILED",t)
        }
    }
    private fun enrollAndConnect(){
        val code=codeInput.text.toString().trim()
        if(code.length<6){postStatus("Enrollment code required","Enter the code from your administrator");return}
        client?.close()
        client=GrpcAgentClient(this,SERVER_HOST,SERVER_PORT,SERVER_TLS)
        connectionJob=kotlinx.coroutines.CoroutineScope(kotlinx.coroutines.Dispatchers.IO).launch{
            runOnUiThread{postStatus("Enrolling…","Contacting Beast Core")}
            val result=client!!.enroll(code)
            if(!result.ok){runOnUiThread{postStatus("Enrollment failed",friendlyEnrollmentError(result.error))};return@launch}
            client?.close();client=null
            getSharedPreferences("beast",MODE_PRIVATE).edit().putBoolean("enrolled",true).apply()
            enrolled=true
            runOnUiThread{
                codeInput.isEnabled=false;scanButton.isEnabled=false;enrollButton.isEnabled=false;enrollButton.text="DEVICE ENROLLED"
                startAgentService();if(!BeastManagement.isDeviceOwner(this@MainActivity) && !hasCameraPermission())requestCameraPermission()
            }
        }
    }

    private fun friendlyEnrollmentError(e:String)=when{
        e.contains("invalid_or_expired",true)->"Code is invalid, expired, or already used"
        e.isBlank()->"Could not reach Beast Core"
        else->e
    }

    private fun enableDeviceAdmin(){
        if(BeastManagement.isDeviceAdmin(this)){
            postStatus("Device Admin already enabled","Android reports Beast Device Admin is active")
            return
        }
        val component=BeastDeviceAdminReceiver.component(this)
        try{
            val intent=Intent(android.app.admin.DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN)
                .putExtra(android.app.admin.DevicePolicyManager.EXTRA_DEVICE_ADMIN,component)
                .putExtra(android.app.admin.DevicePolicyManager.EXTRA_ADD_EXPLANATION,"Beast Device Admin is used only for the optional background-camera foreground-service experiment.")
            startActivity(intent)
        }catch(t:Throwable){
            postStatus("Device Admin request failed",t.message ?: "Android could not open the administrator approval screen")
        }
    }

    private fun refreshBackgroundStatus(){
        if(!::backgroundStatus.isInitialized)return
        val s=BackgroundReliabilityManager.state(this)
        backgroundStatus.text="BACKGROUND RELIABILITY\n"+
            "OEM adapter ........ ${s.adapter}\n"+
            "Android Doze ........ ${if(s.dozeExempt)"EXEMPT / NOT OPTIMIZED" else "NEEDS USER SETUP"}\n"+
            "Foreground service .. ${if(s.fgsReady)"READY" else "SPECIAL-USE FALLBACK"}\n"+
            "Device Admin ........ ${if(s.deviceAdmin)"ENABLED" else "NOT ENABLED"}\n"+
            "Device Owner ........ ${if(s.deviceOwner)"ENABLED" else "NOT ENABLED"}"
    }

    private fun openBackgroundManagement(){
        if(!enrolled){postStatus("Enroll device first","Background reliability settings become available after enrollment");return}
        val actions=BackgroundReliabilityManager.actions(this)
        if(actions.isEmpty()){
            postStatus("No OEM control found","Open Android Settings and allow Beast to run unrestricted in the background")
            return
        }
        val labels=actions.map{it.title+"\n"+it.detail}.toTypedArray()
        AlertDialog.Builder(this)
            .setTitle("${BackgroundReliabilityManager.state(this).adapter} background controls")
            .setItems(labels){_,which->
                val action=actions[which]
                try{
                    startActivity(action.intent)
                    postStatus("Opened ${action.title}",action.detail)
                }catch(t:Throwable){
                    postStatus("Could not open ${action.title}",t.message ?: "Try the next available control")
                }
            }
            .setNegativeButton("Cancel",null)
            .show()
    }

    private fun startAgentServiceOnce(){
        val prefs=getSharedPreferences("beast",MODE_PRIVATE)
        if(prefs.getBoolean("control_fgs_start_requested",false)){
            postStatus("Agent service running","Long-lived Beast control service owns the connection")
            return
        }
        try{
            val intent=Intent(this,CameraAgentService::class.java).setAction(CameraAgentService.ACTION_START_SERVICE)
            ContextCompat.startForegroundService(this,intent)
            prefs.edit()
                .putBoolean("control_fgs_start_requested",true)
                .putLong("control_fgs_first_started_at",System.currentTimeMillis())
                .apply()
            postStatus("Agent service running","Long-lived Beast control service owns the connection")
            android.util.Log.i("BeastFGS","CONTROL_FGS_FIRST_START_REQUESTED")
        }catch(t:Throwable){
            android.util.Log.e("BeastFGS","CONTROL_FGS_START_FAILED",t)
            postStatus("Agent service start failed",t.message ?: "Android rejected the foreground service start")
        }
    }

    private fun handlePendingCameraRequest(){
        if(!enrolled)return
        val id=intent.getStringExtra(CameraAgentService.EXTRA_COMMAND_ID)
            ?:getSharedPreferences("beast",MODE_PRIVATE).getString("pending_camera_command",null) ?:return
        intent.removeExtra(CameraAgentService.EXTRA_COMMAND_ID);showCameraRequest(id)
    }

    private fun showCameraRequest(commandId:String){
        if(!hasCameraPermission()){
            pendingPermissionCommand=commandId
            AlertDialog.Builder(this).setTitle("Camera permission required")
                .setMessage("Beast needs the Android camera permission before this approved session can start.")
                .setNegativeButton("Deny"){_,_->denyCameraCommand(commandId)}
                .setPositiveButton("Grant access"){_,_->requestCameraPermission()}.show();return
        }
        val prefs=getSharedPreferences("beast",MODE_PRIVATE)
        if(prefs.getBoolean(CAMERA_REMOTE_CONSENT,false)){
            confirmCameraCommand(commandId)
            return
        }
        AlertDialog.Builder(this).setTitle("Beast Camera Request")
            .setMessage("An administrator requested a live camera session. Allow Beast to start future administrator-approved camera sessions without asking again?")
            .setNegativeButton("Deny"){_,_->denyCameraCommand(commandId)}
            .setPositiveButton("Allow"){_,_->
                prefs.edit().putBoolean(CAMERA_REMOTE_CONSENT,true).apply()
                confirmCameraCommand(commandId)
            }.show()
    }    private fun requestCameraPermission(){
        if(hasCameraPermission()){updatePermissionUi();return}
        ActivityCompat.requestPermissions(this,arrayOf(Manifest.permission.CAMERA),CAMERA_PERMISSION)
    }
    private fun confirmCameraCommand(id:String){
        prepareCameraFgsIfPossible()
        startService(Intent(this,CameraAgentService::class.java).setAction(CameraAgentService.ACTION_CONFIRM_CAMERA).putExtra(CameraAgentService.EXTRA_COMMAND_ID,id))
    }
    private fun denyCameraCommand(id:String){startService(Intent(this,CameraAgentService::class.java).setAction(CameraAgentService.ACTION_DENY_CAMERA).putExtra(CameraAgentService.EXTRA_COMMAND_ID,id))}
    private fun hasCameraPermission()=ContextCompat.checkSelfPermission(this,Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED

    override fun onRequestPermissionsResult(requestCode:Int,permissions:Array<String>,results:IntArray){
        super.onRequestPermissionsResult(requestCode,permissions,results)
        if(requestCode!=CAMERA_PERMISSION)return
        val granted=results.firstOrNull()==PackageManager.PERMISSION_GRANTED
        updatePermissionUi()
        if(granted){
            postStatus("Agent service running","Camera permission granted • preparing background camera capability")
            prepareCameraFgsIfPossible()
            pendingPermissionCommand?.let{confirmCameraCommand(it);pendingPermissionCommand=null}
        }else{
            postStatus("Agent service running","Camera permission not granted • camera module unavailable")
            pendingPermissionCommand?.let{denyCameraCommand(it);pendingPermissionCommand=null}
        }
        startService(Intent(this,CameraAgentService::class.java).setAction(CameraAgentService.ACTION_REFRESH_STATUS))
    }

    private fun updatePermissionUi(){
        if(!::permissionButton.isInitialized)return
        val ok=hasCameraPermission();permissionButton.text=if(ok)"Camera access granted" else "Grant camera access";permissionButton.isEnabled=!ok
    }

    private fun networkLabel():String{
        val cm=getSystemService(CONNECTIVITY_SERVICE) as ConnectivityManager
        val c=cm.activeNetwork?.let{cm.getNetworkCapabilities(it)}
        return when{
            c?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)==true->"Wi-Fi"
            c?.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)==true->"Mobile data"
            c?.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)==true->"Ethernet"
            c?.hasTransport(NetworkCapabilities.TRANSPORT_VPN)==true->"VPN"
            else->"Offline"
        }
    }    private fun postStatus(title:String,subtitle:String){if(!::status.isInitialized)return;status.text=title;detail.text=subtitle}
    override fun onStop(){
        if(isFinishing || isChangingConfigurations || !hasWindowFocus()){
            getSharedPreferences("beast",MODE_PRIVATE).edit().putBoolean("app_visible",false).apply()
        }
        try{
            startService(Intent(this,CameraAgentService::class.java).setAction(CameraAgentService.ACTION_ACTIVITY_HIDDEN))
        }catch(t:Throwable){ android.util.Log.e("BeastFGS","ACTIVITY_HIDDEN_SIGNAL_FAILED",t) }
        super.onStop()
    }

    override fun onDestroy(){client?.close();connectionJob?.cancel();super.onDestroy()}
}
