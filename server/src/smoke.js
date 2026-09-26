const base='http://127.0.0.1:8787';
async function call(path, options={}) { const r=await fetch(base+path,options); return await r.text(); }
const enroll=await call('/api/enroll',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({deviceId:'test-android-01',name:'Test Android',agentVersion:'0.1.0',modules:['core']})});
console.log('ENROLL',enroll);
console.log('DEVICES',await call('/api/devices'));
