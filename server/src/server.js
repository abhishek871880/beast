import http from 'node:http';
import crypto from 'node:crypto';

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '127.0.0.1';
const devices = new Map();
const commands = new Map();

function json(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {'content-type':'application/json','content-length':Buffer.byteLength(data)});
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve,reject)=>{
    let s=''; req.on('data',c=>{s+=c;if(s.length>1e6) req.destroy();});
    req.on('end',()=>{try{resolve(s?JSON.parse(s):{});}catch(e){reject(e);}});
    req.on('error',reject);
  });
}

function deviceView(d) {
  return {deviceId:d.deviceId,name:d.name,status:d.status,lastSeen:d.lastSeen,agentVersion:d.agentVersion,modules:d.modules||[]};
}

const server = http.createServer(async (req,res)=>{
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (req.method==='GET' && url.pathname==='/health') return json(res,200,{ok:true,service:'beast-core',time:Date.now()});
    if (req.method==='GET' && url.pathname==='/api/devices') return json(res,200,{devices:[...devices.values()].map(deviceView)});

    if (req.method==='POST' && url.pathname==='/api/enroll') {
      const body=await readBody(req); const id=body.deviceId || crypto.randomUUID();
      const now=Date.now();
      const d={deviceId:id,name:body.name||'Android Device',status:'online',lastSeen:now,agentVersion:body.agentVersion||'unknown',modules:body.modules||[]};
      devices.set(id,d); return json(res,200,{ok:true,device:d,token:crypto.randomBytes(24).toString('hex')});
    }

    if (req.method==='POST' && url.pathname.startsWith('/api/device/') && url.pathname.endsWith('/heartbeat')) {
      const id=url.pathname.split('/')[3], body=await readBody(req), d=devices.get(id);
      if(!d) return json(res,404,{ok:false,error:'device_not_found'});
      Object.assign(d,{status:'online',lastSeen:Date.now(),agentVersion:body.agentVersion||d.agentVersion,modules:body.modules||d.modules});
      return json(res,200,{ok:true,serverTime:Date.now()});
    }

    if (req.method==='POST' && url.pathname==='/api/commands') {
      const body=await readBody(req); if(!body.deviceId || !body.type) return json(res,400,{ok:false,error:'deviceId_and_type_required'});
      const command={commandId:crypto.randomUUID(),deviceId:body.deviceId,type:body.type,payload:body.payload||{},createdAt:Date.now(),status:'queued'};
      commands.set(command.commandId,command); return json(res,202,{ok:true,command});
    }

    if (req.method==='GET' && url.pathname.startsWith('/api/device/') && url.pathname.endsWith('/commands')) {
      const id=url.pathname.split('/')[3]; const pending=[...commands.values()].filter(c=>c.deviceId===id && c.status==='queued');
      pending.forEach(c=>c.status='delivered'); return json(res,200,{commands:pending});
    }

    if (req.method==='POST' && url.pathname==='/api/events') {
      const body=await readBody(req); const c=commands.get(body.commandId);
      if(c){c.status=body.type==='COMMAND_RESULT'?'completed':c.status;c.result=body.payload||{};c.completedAt=Date.now();}
      return json(res,202,{ok:true});
    }

    json(res,404,{ok:false,error:'not_found'});
  } catch(e) { json(res,500,{ok:false,error:'internal_error'}); }
});

server.listen(PORT,HOST,()=>console.log(`BEAST_CORE_READY http://${HOST}:${PORT}`));
