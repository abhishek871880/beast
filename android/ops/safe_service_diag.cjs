const fs=require("fs");
const p="C:\\Users\\MPEZ\\.beast-workspace\\chain\\android\\app\\src\\main\\java\\com\\beast\\agent\\CameraAgentService.kt";
let s=fs.readFileSync(p,"utf8");
if(!s.includes("PROCESS_RECREATED")){
 const marker="        super.onCreate()";
 const i=s.indexOf(marker);
 if(i<0)throw Error("onCreate anchor");
 const end=i+marker.length;
 const add="\\n        val servicePrefs=getSharedPreferences(\"beast\",MODE_PRIVATE)\\n        val previousPid=servicePrefs.getInt(\"service_pid\",-1)\\n        if(previousPid>0 && previousPid!=android.os.Process.myPid()){\\n            servicePrefs.edit().putString(\"last_service_event\",\"process_recreated_previous_pid=\"+previousPid).putLong(\"last_service_event_at\",System.currentTimeMillis()).apply()\\n            android.util.Log.w(\"BeastAgent\",\"PROCESS_RECREATED previousPid=\"+previousPid+\" currentPid=\"+android.os.Process.myPid())\\n        }\\n        servicePrefs.edit().putLong(\"service_started_at\",System.currentTimeMillis()).putInt(\"service_pid\",android.os.Process.myPid()).apply()";
 s=s.slice(0,end)+add+s.slice(end);
}
fs.writeFileSync(p,s,"utf8");
console.log("SAFE_SERVICE_DIAG_OK");