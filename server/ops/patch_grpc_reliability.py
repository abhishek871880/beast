from pathlib import Path
p=Path(r"C:\Users\MPEZ\.beast-workspace\chain\server\src\grpc-server.js")
s=p.read_text(encoding="utf-8")
a=s.index("function commandStream(call){")
b=s.index("    if(m.commandResult)",a)
head="""function commandStream(call){
  let boundDeviceId=null;
  const connectedAt=Date.now();
  call.on('data',m=>{
    const id=m.deviceId;
    if(!boundDeviceId)boundDeviceId=id;
    const keys=Object.keys(m).filter(k=>k!=="deviceId");
    console.log("STREAM_DATA",id,keys);
    if(!devices.has(id))return;
    const previous=streams.get(id);
    if(previous&&previous!==call){console.warn("STREAM_REPLACED",JSON.stringify({deviceId:id,at:Date.now()}));try{previous.end()}catch{}}
    streams.set(id,call);
    streamMeta.set(id,{connectedAt,disconnectedAt:0,disconnectReason:null,peer:typeof call.getPeer==="function"?call.getPeer():null});
    const d=devices.get(id);
    d.lastSeenMs=Date.now();
    d.lastStreamConnectedAt=connectedAt;
    delete d.lastStreamDisconnectedAt;
    delete d.lastStreamDisconnectReason;

"""
s=s[:a]+head+s[b:]
s=s.replace('deviceId:streamId()','deviceId:boundDeviceId')
s=s.replace("const grpcServer=new grpc.Server();","""const grpcServer=new grpc.Server({
  'grpc.keepalive_time_ms':20000,
  'grpc.keepalive_timeout_ms':10000,
  'grpc.keepalive_permit_without_calls':1,
  'grpc.http2.max_pings_without_data':0,
  'grpc.http2.min_time_between_pings_ms':10000,
  'grpc.http2.max_ping_strikes':0,
  'grpc.max_receive_message_length':8*1024*1024,
  'grpc.max_send_message_length':8*1024*1024
});""")
s=s.replace("map(d=>({...d,online:streams.has(d.deviceId)}))","map(d=>({...d,...streamStatus(d.deviceId)}))")
s=s.replace("return json(res,200,{...d,online:streams.has(id),camera:cameraModule.info(id)});","return json(res,200,{...d,...streamStatus(id),camera:cameraModule.info(id)});")
p.write_text(s,encoding="utf-8",newline="\n")
print("PATCH_SCRIPT_OK")