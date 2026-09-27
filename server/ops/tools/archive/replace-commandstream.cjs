const fs=require('fs');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');const a=s.indexOf('function commandStream(call){');const b=s.indexOf('function sendCommand(',a);if(a<0||b<0)throw new Error('bounds');
const fn=`function commandStream(call){
  call.on('data',m=>{
    const id=m.deviceId;
    const keys=Object.keys(m).filter(k=>k!=="deviceId");
    console.log("STREAM_DATA",id,keys);
    if(!devices.has(id))return;
    streams.set(id,call);
    const d=devices.get(id);
    d.lastSeenMs=Date.now();

    if(m.commandResult){
      console.log("RESULT",id,m.commandResult.commandId,"ok="+m.commandResult.ok);
      if(!m.commandResult.ok) console.log("RESULT_ERROR",id,m.commandResult.commandId,m.commandResult.error||"unknown");
      if(m.commandResult.payloadJson?.length){
        try{
          const p=JSON.parse(Buffer.from(m.commandResult.payloadJson).toString("utf8"));
          if(p.module==="camera"&&typeof p.permission==="boolean"){
            d.cameraPermissionGranted=p.permission;
            d.lastCameraPermissionCheckAt=Date.now();
            saveTenantData();
          }
        }catch{}
      }
    }

    if(m.event){
      console.log("EVENT",id,m.event.type);
      if(m.event.type==="device.info"&&m.event.payloadJson?.length){
        try{
          const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));
          d.metadata={...(d.metadata||{}),...p};
          d.lastSeenMs=Date.now();
          saveTenantData();
        }catch{}
      }
      if(m.event.type==="camera.error"&&m.event.payloadJson?.length){
        try{
          const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));
          d.cameraError=p.message||"camera_error";
          d.cameraErrorAt=Date.now();
          d.lastSeenMs=Date.now();
          saveTenantData();
          console.log("CAMERA_ERROR",id,d.cameraError);
        }catch{}
      }
      if(m.event.type==="camera.permission"&&m.event.payloadJson?.length){
        try{
          const p=JSON.parse(Buffer.from(m.event.payloadJson).toString("utf8"));
          if(typeof p.permission==="boolean"){
            d.cameraPermissionGranted=p.permission;
            d.lastCameraPermissionCheckAt=Date.now();
            saveTenantData();
          }
        }catch{}
      }
    }

    if(keys.includes("cameraFrame")){
      try{
        const f=m.cameraFrame;
        console.log("FRAME_HANDLER_ENTER",id,!!f,f?Object.keys(f):[],f?.jpeg?.length||0);
        if(f&&f.jpeg){
          const jpeg=Buffer.from(f.jpeg);
          cameraFrames.set(id,{
            jpeg,
            width:Number(f.width),
            height:Number(f.height),
            unixMs:Number(f.unixMs),
            receivedAt:Date.now()
          });
          delete d.cameraError;
          delete d.cameraErrorAt;
          d.lastSeenMs=Date.now();
          saveTenantData();
          console.log("FRAME_RECEIVED",id,jpeg.length);
        }
      }catch(e){
        console.error("FRAME_HANDLER_ERROR",id,e?.stack||e);
      }
    }
  });

  const cleanup=()=>{
    for(const [id,s] of streams){
      if(s===call)streams.delete(id);
    }
  };
  call.on("end",()=>{cleanup();call.end();});
  call.on("error",cleanup);
}
`;
s=s.slice(0,a)+fn+s.slice(b);fs.writeFileSync(p,s);console.log("COMMAND_STREAM_REPLACED");