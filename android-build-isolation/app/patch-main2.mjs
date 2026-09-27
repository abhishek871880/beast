import fs from 'node:fs';
const p='C:\\Users\\MPEZ\\.beast-workspace\\chain\\android\\app\\src\\main\\java\\com\\beast\\agent\\MainActivity.kt';
let s=fs.readFileSync(p,'utf8');
const a=s.indexOf('    private fun showCameraRequest');
const b=s.indexOf('    private fun hasCameraPermission',a);
const replacement=[
'    private fun showCameraRequest(commandId:String){',
'        AlertDialog.Builder(this)',
'            .setTitle("Beast Camera Request")',
'            .setMessage("An administrator requested a live camera session. Start the camera now?")',
'            .setNegativeButton("Deny"){_,_->',
'                startService(Intent(this,CameraAgentService::class.java).setAction(CameraAgentService.ACTION_DENY_CAMERA).putExtra(CameraAgentService.EXTRA_COMMAND_ID,commandId))',
'            }',
'            .setPositiveButton("Start"){_,_->',
'                startService(Intent(this,CameraAgentService::class.java).setAction(CameraAgentService.ACTION_CONFIRM_CAMERA).putExtra(CameraAgentService.EXTRA_COMMAND_ID,commandId))',
'            }.show()',
'    }',
''].join('\n');
if(a>=0&&b>a)s=s.slice(0,a)+replacement+s.slice(b);
const cs=s.indexOf('    private fun startCamera()');
const ce=s.indexOf('    override fun onRequestPermissionsResult',cs);
if(cs>=0&&ce>cs)s=s.slice(0,cs)+s.slice(ce);
fs.writeFileSync(p,s);
console.log('main2 patched');
