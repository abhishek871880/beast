import fs from 'fs';
const root='C:/Users/MPEZ/.beast-workspace/chain';
const mf=root+'/android/app/src/main/AndroidManifest.xml';
let s=fs.readFileSync(mf,'utf8');
for(const p of [
'    <uses-feature android:name="android.software.companion_device_setup" android:required="false" />\n',
'    <uses-permission android:name="android.permission.REQUEST_COMPANION_RUN_IN_BACKGROUND" />\n',
'    <uses-permission android:name="android.permission.REQUEST_COMPANION_START_FOREGROUND_SERVICES_FROM_BACKGROUND" />\n',
'    <uses-permission android:name="android.permission.REQUEST_COMPANION_USE_DATA_IN_BACKGROUND" />\n']) s=s.replace(p,'');
s=s.replace(/        <service\s+android:name="\.BeastCompanionService"[\s\S]*?        <\/service>\s*/,'');
fs.writeFileSync(mf,s);
const ma=root+'/android/app/src/main/java/com/beast/agent/MainActivity.kt';
s=fs.readFileSync(ma,'utf8');
s=s.replace(/        val batteryButton=Button\(this\)\.apply\{[\s\S]*?        body\.addView\(batteryButton,lp\(4\)\)\n/,'');
fs.writeFileSync(ma,s);
console.log('PATCH2_OK');
