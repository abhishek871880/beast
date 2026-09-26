import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';
const proto='C:\\Users\\MPEZ\\.beast-workspace\\chain\\server\\proto\\beast.proto';
const def=protoLoader.loadSync(proto,{keepCase:false,longs:String,enums:String,defaults:true,oneofs:true});
const pkg=grpc.loadPackageDefinition(def).beast.v1;
const c=new pkg.DeviceService('127.0.0.1:50051',grpc.credentials.createInsecure());
c.enroll({deviceId:'5e2a1e022a5803f1',name:'Android Emulator Camera Test',agentVersion:'0.5.0',modules:['core','camera'],enrollmentCode:'E2E5E2A1'},(e,r)=>{if(e){console.error(e);process.exit(1)}console.log(JSON.stringify(r));process.exit(r.ok?0:2)});