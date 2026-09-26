const fs=require('fs');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');
const old="document.querySelector('#cameraPill').textContent=s.active?'Live streaming':(s.connected?'Ready':'Device offline');";
const neu="document.querySelector('#cameraPill').textContent=s.active?'Live streaming':(s.lastError?'Error':(s.connected?'Ready':'Device offline'));";
if(!s.includes(old))throw new Error('pill line missing');s=s.replace(old,neu);
const old2="document.querySelector('#message').textContent=!d.online?'Device is offline.':(!s.permissionGranted?'Grant camera permission on the phone before requesting a session.':(d.metadata?.deviceOwner?'Managed device: camera can start without reopening Beast.':'The phone will ask the user to explicitly approve the camera session.'));";
const neu2="document.querySelector('#message').textContent=!d.online?'Device is offline.':(s.lastError?('Camera error: '+s.lastError):(!s.permissionGranted?'Grant camera permission on the phone before requesting a session.':(d.metadata?.deviceOwner?'Managed device: camera can start without reopening Beast.':'Camera is ready. The first approved session may ask for one-time Beast consent; later approved sessions start without that prompt.')));";
if(!s.includes(old2))throw new Error('message line missing');s=s.replace(old2,neu2);
fs.writeFileSync(p,s);console.log('USER_CAMERA_STATUS_PATCHED');