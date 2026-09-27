const fs=require('fs');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');const a=s.indexOf('    if(Object.prototype.hasOwnProperty.call(m,"cameraFrame")){');const b=s.indexOf('  });',a);const block=`    if(Object.prototype.hasOwnProperty.call(m,"cameraFrame")){
      try{
        const f=m.cameraFrame;
        console.log("FRAME_HANDLER_ENTER",id,!!f, f&&Object.keys(f), f&&f.jpeg&&f.jpeg.length);
        if(f){
          const bytes=Buffer.from(f.jpeg);
          console.log("FRAME_RECEIVED",id,bytes.length);
          cameraFrames.set(id,{jpeg:bytes,width:Number(f.width),height:Number(f.height),unixMs:Number(f.unixMs),receivedAt:Date.now()});
          const d=devices.get(id);
          if(d){delete d.cameraError;delete d.cameraErrorAt;d.lastSeenMs=Date.now();saveTenantData();}
        }
      }catch(e){console.error("FRAME_HANDLER_ERROR",id,e&&e.stack||e);}
    }
`;s=s.slice(0,a)+block+s.slice(b);fs.writeFileSync(p,s);console.log('FRAME_CATCH_PATCHED');