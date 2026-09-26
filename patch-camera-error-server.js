const fs=require('fs');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');
s=s.replace("console.log('RESULT',id,m.commandResult.commandId,'ok='+m.commandResult.ok);","console.log('RESULT',id,m.commandResult.commandId,'ok='+m.commandResult.ok); if(!m.commandResult.ok) console.log('RESULT_ERROR',id,m.commandResult.commandId,m.commandResult.error||'unknown');");
const marker="if(m.event.type==='camera.permission'&&m.event.payloadJson?.length){";
const block=`if(m.event.type==='camera.error'&&m.event.payloadJson?.length){
        try{
          const p=JSON.parse(Buffer.from(m.event.payloadJson).toString('utf8')),d=devices.get(id);
          if(d){d.cameraError=p.message||'camera_error';d.cameraErrorAt=Date.now();d.lastSeenMs=Date.now();saveTenantData();}
          console.log('CAMERA_ERROR',id,p.message||'camera_error');
        }catch{}
      }
      `;
if(!s.includes("m.event.type==='camera.error'"))s=s.replace(marker,block+marker);
s=s.replace("cameraFrames.set(id,{jpeg:Buffer.from(f.jpeg),width:f.width,height:f.height,unixMs:Number(f.unixMs),receivedAt:Date.now()});","cameraFrames.set(id,{jpeg:Buffer.from(f.jpeg),width:f.width,height:f.height,unixMs:Number(f.unixMs),receivedAt:Date.now()}); const d=devices.get(id); if(d){delete d.cameraError;delete d.cameraErrorAt;d.lastSeenMs=Date.now();saveTenantData();}");
fs.writeFileSync(p,s);console.log('SERVER_CAMERA_ERRORS_PATCHED');