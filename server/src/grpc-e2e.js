import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';

const PROTO='C:\\Users\\MPEZ\\.beast-workspace\\chain\\server\\proto\\beast.proto';
const def=protoLoader.loadSync(PROTO,{keepCase:false,longs:String,enums:String,defaults:true,oneofs:true});
const pkg=grpc.loadPackageDefinition(def).beast.v1;
const id='e2e-agent-01';
const client=new pkg.DeviceService('127.0.0.1:50051',grpc.credentials.createInsecure());

const enrolled=await new Promise((resolve,reject)=>client.enroll({deviceId:id,name:'E2E Agent',agentVersion:'0.1.0',modules:['core']},(e,r)=>e?reject(e):resolve(r)));
console.log('E2E_ENROLL_OK',enrolled.ok);

const stream=client.commandStream();
stream.on('data',m=>{
  if(m.command){
    console.log('E2E_COMMAND_RECEIVED',m.command.type,m.command.commandId);
    stream.write({deviceId:id,commandResult:{commandId:m.command.commandId,ok:true,payloadJson:Buffer.from(JSON.stringify({received:true}))}});
  }
});
stream.write({deviceId:id,heartbeat:{deviceId:id,agentVersion:'0.1.0',modules:['core'],unixMs:Date.now()}});
console.log('E2E_STREAM_READY');
setTimeout(()=>stream.end(),10000);
