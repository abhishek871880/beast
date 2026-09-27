import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
const root="C:\\Users\\MPEZ\\.beast-workspace\\chain";
const def=protoLoader.loadSync(root+"\\server\\proto\\beast.proto",{keepCase:false,longs:String,enums:String,defaults:true,oneofs:true});
const pkg=grpc.loadPackageDefinition(def).beast.v1;
const c=new pkg.DeviceService("127.0.0.1:50053",grpc.credentials.createInsecure());
const req=c.commandStream({
  onNext:()=>{},
  onError:e=>{console.log("CLIENT_ERROR",e.code,e.details);process.exit(0)},
  onEnd:()=>{console.log("CLIENT_END");process.exit(0)}
});
req.on("error",()=>{});
req.write({deviceId:"ff5b80952d99f9e0",heartbeat:{deviceId:"ff5b80952d99f9e0",agentVersion:"smoke",modules:["core"],unixMs:Date.now()}});
setTimeout(()=>req.end(),1200);