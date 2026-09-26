const fs=require('fs');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');const a=s.indexOf('    fun sendCommandResult');const b=s.indexOf('    fun close()',a);if(a<0||b<0)throw new Error('markers missing');const block=`    fun sendCommandResult(commandId:String,ok:Boolean,payloadJson:ByteArray=ByteArray(0),error:String=""){
        commandObserver?.let { observer -> synchronized(observer) {
            observer.onNext(AgentMessage.newBuilder().setDeviceId(deviceId).setCommandResult(
                CommandResult.newBuilder().setCommandId(commandId).setOk(ok)
                    .setPayloadJson(com.google.protobuf.ByteString.copyFrom(payloadJson))
                    .setError(error).build()
            ).build())
        }}
    }

    fun sendEvent(type:String,payloadJson:ByteArray=ByteArray(0)){
        android.util.Log.i("BeastGrpc","SEND_EVENT "+type+" observer="+(commandObserver!=null))
        commandObserver?.let { observer -> synchronized(observer) {
            observer.onNext(AgentMessage.newBuilder().setDeviceId(deviceId).setEvent(
                Event.newBuilder().setType(type)
                    .setPayloadJson(com.google.protobuf.ByteString.copyFrom(payloadJson))
                    .setUnixMs(System.currentTimeMillis()).build()
            ).build())
        }}
    }

    fun sendCameraFrame(jpeg:ByteArray,width:Int,height:Int){
        if(jpeg.isNotEmpty() && System.currentTimeMillis()%3000<130)
            android.util.Log.i("BeastGrpc","SEND_FRAME "+jpeg.size+" observer="+(commandObserver!=null))
        commandObserver?.let { observer -> synchronized(observer) {
            observer.onNext(AgentMessage.newBuilder().setDeviceId(deviceId).setCameraFrame(
                CameraFrame.newBuilder().setDeviceId(deviceId)
                    .setJpeg(com.google.protobuf.ByteString.copyFrom(jpeg))
                    .setUnixMs(System.currentTimeMillis()).setWidth(width).setHeight(height).build()
            ).build())
        }}
    }

`;s=s.slice(0,a)+block+s.slice(b);fs.writeFileSync(p,s);console.log('GRPC_METHODS_FIXED');