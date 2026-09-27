const fs=require('fs');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');const a=s.indexOf('    if(m.cameraFrame){');const b=s.indexOf('  });',a);if(a<0||b<0)throw new Error('bounds');const block=`    if(Object.prototype.hasOwnProperty.call(m,"cameraFrame")){
      const f=m.cameraFrame;
      if(f){
        const bytes=Buffer.from(f.jpeg);
        console.log("FRAME_RECEIVED",id,bytes.length);
        cameraFrames.set(id,{jpeg:bytes,width:Number(f.width),height:Number(f.height),unixMs:Number(f.unixMs),receivedAt:Date.now()});
        const d=devices.get(id);
        if(d){delete d.cameraError;delete d.cameraErrorAt;d.lastSeenMs=Date.now();saveTenantData();}
      }
    }
`;s=s.slice(0,a)+block+s.slice(b);fs.writeFileSync(p,s);console.log('FRAME_HANDLER_FINAL');