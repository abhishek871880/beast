const fs=require('fs');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');s=s.replace('import io.grpc.okhttp.OkHttpChannelBuilder','import io.grpc.okhttp.OkHttpChannelBuilder'+String.fromCharCode(10)+'import io.grpc.stub.ClientResponseObserver'+String.fromCharCode(10)+'import io.grpc.stub.ClientCallStreamObserver');const a=s.indexOf('    fun connectCommandStream(');const b=s.indexOf('    fun sendHeartbeat()',a);if(a<0||b<0)throw new Error('markers');const block=`    fun connectCommandStream(onCommand: (String, String, ByteArray) -> Unit, onDisconnected: () -> Unit): CountDownLatch {
        val latch=CountDownLatch(1)
        disconnectedLatch=latch
        val responseObserver=object:ClientResponseObserver<ServerMessage,ServerMessage>{
            override fun beforeStart(requestStream:ClientCallStreamObserver<AgentMessage>){
                commandObserver=requestStream
                requestStream.setOnReadyHandler{
                    android.util.Log.i("BeastGrpc","STREAM_READY")
                    if(commandObserver===requestStream) sendHeartbeat()
                }
            }
            override fun onNext(message:ServerMessage){
                if(message.hasCommand()){
                    val c=message.command
                    onCommand(c.type,c.commandId,c.payloadJson.toByteArray())
                }
            }
            override fun onError(t:Throwable){
                android.util.Log.e("BeastGrpc","STREAM_ERROR "+(t.message ?: t.javaClass.simpleName),t)
                commandObserver=null
                latch.countDown()
                onDisconnected()
            }
            override fun onCompleted(){
                android.util.Log.w("BeastGrpc","STREAM_COMPLETED")
                commandObserver=null
                latch.countDown()
                onDisconnected()
            }
        }
        stub.commandStream(responseObserver)
        return latch
    }

`;s=s.slice(0,a)+block+s.slice(b);fs.writeFileSync(p,s);console.log('READY_STREAM_PATCHED');