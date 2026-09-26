const fs=require('fs');
const p='C:\\Users\\MPEZ\\.beast-workspace\\chain\\android\\app\\src\\main\\java\\com\\beast\\agent\\MainActivity.kt';
let s=fs.readFileSync(p,'utf8');
s=s.replace('private const val CAMERA_PERMISSION=1001','private const val CAMERA_PERMISSION=1001\\n        private const val CAMERA_REMOTE_CONSENT="camera_remote_consent"');
const a=s.indexOf('    private fun showCameraRequest(commandId:String){');
const b=s.indexOf('\n    private fun requestCameraPermission()',a);
if(a<0||b<0) throw new Error('block bounds not found');
const neu=`    private fun showCameraRequest(commandId:String){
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
    }
`;
s=s.slice(0,a)+neu+s.slice(b);
fs.writeFileSync(p,s);
console.log('CAMERA_CONSENT_PATCHED');
