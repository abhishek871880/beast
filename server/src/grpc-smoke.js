import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';
const p='C:\\Users\\MPEZ\\.beast-workspace\\chain\\server\\proto\\beast.proto';
const d=protoLoader.loadSync(p,{keepCase:false,longs:String,defaults:true,oneofs:true});
const pkg=grpc.loadPackageDefinition(d).beast.v1;
const c=new pkg.DeviceService('127.0.0.1:50051',grpc.credentials.createInsecure());
c.enroll({deviceId:'grpc-test-01',name:'gRPC Test',agentVersion:'0.1.0',modules:['core']},(e,r)=>{if(e)throw e;console.log('GRPC_ENROLL',r.ok,r.device.deviceId);c.heartbeat({deviceId:'grpc-test-01',agentVersion:'0.1.0',modules:['core'],unixMs:Date.now()},(e2,r2)=>{if(e2)throw e2;console.log('GRPC_HEARTBEAT',r2.ok);process.exit(0);});});
