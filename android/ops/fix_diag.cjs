const fs=require("fs");
const p="C:\\Users\\MPEZ\\.beast-workspace\\chain\\android\\app\\src\\main\\java\\com\\beast\\agent\\GrpcAgentClient.kt";
let s=fs.readFileSync(p,"utf8");
s=s.replace(/\\\\n/g,"\\n");
s=s.replace("import io.grpc.ManagedChannel\\nimport io.grpc.Status\\nimport java.util.UUID","import io.grpc.ManagedChannel\\nimport io.grpc.Status\\nimport java.util.UUID");
s=s.replace("private var disconnectedLatch: CountDownLatch?=null","private var disconnectedLatch: CountDownLatch?=null\\n    private var streamAttemptId:String?=null\\n    private var streamStartedAt:Long=0L");
s=s.replace("val cause=t?.cause?.let{it.javaClass.name+\"\":\"+(it.message ?: \"\")} ?: \"\"","val cause=t?.cause?.let{it.javaClass.name+\":\"+(it.message ?: \"\")} ?: \"\"");
s=s.replace("        val latch=CountDownLatch(1)\\n        disconnectedLatch=latch","        val latch=CountDownLatch(1)\\n        streamAttemptId=UUID.randomUUID().toString()\\n        streamStartedAt=System.currentTimeMillis()\\n        recordTransport(\"stream_start\")\\n        disconnectedLatch=latch");
const oldErr=`                appContext.getSharedPreferences("beast",Context.MODE_PRIVATE).edit()
                    .putString("last_grpc_disconnect","error:"+reason)
                    .putLong("last_grpc_disconnect_at",System.currentTimeMillis()).apply()`;
const oldDone=`                appContext.getSharedPreferences("beast",Context.MODE_PRIVATE).edit()
                    .putString("last_grpc_disconnect","completed")
                    .putLong("last_grpc_disconnect_at",System.currentTimeMillis()).apply()`;
s=s.replace(oldErr,`                recordTransport("stream_error",reason,t)`);
s=s.replace(oldDone,`                recordTransport("stream_completed")`);
fs.writeFileSync(p,s,"utf8");
console.log("FIXED");