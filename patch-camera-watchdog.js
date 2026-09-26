const fs=require('fs');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');
s=s.replace('private var runningCamera=false','private var runningCamera=false\n    private var cameraWatchJob:Job?=null\n    private var pendingStartCommand:String?=null');
const old='''        camera=CameraStreamer(this,this,null,facing,
            {jpeg,w,h->client?.sendCameraFrame(jpeg,w,h)},
            {
                runningCamera=true
                updateNotification("Beast Camera active • "+if(facing.equals("front",true))"Front camera" else "Back camera")
                commandId?.let{client?.sendCommandResult(it,true,"""{"captured":true,"camera":"started"}""".toByteArray())}
            },
            {t->
                runningCamera=false
                camera=null
                try{startAgentForeground(false)}catch(_:Throwable){}
                updateNotification("Beast Agent active • Camera failed")
                commandId?.let{client?.sendCommandResult(it,false,error="camera_start_failed: "+(t.message ?: t.javaClass.simpleName))}
                sendCameraError(t)
            }
        )
        camera?.start()''';
const neu='''        pendingStartCommand=commandId
        cameraWatchJob?.cancel()
        camera=CameraStreamer(this,this,null,facing,
            {jpeg,w,h->
                if(!runningCamera){
                    runningCamera=true
                    updateNotification("Beast Camera active • "+if(facing.equals("front",true))"Front camera" else "Back camera")
                    pendingStartCommand?.let{client?.sendCommandResult(it,true,"""{"captured":true,"camera":"started","first_frame":true}""".toByteArray())}
                    pendingStartCommand=null
                }
                try{client?.sendCameraFrame(jpeg,w,h)}catch(_:Throwable){}
            },
            {
                updateNotification("Beast Camera starting…")
                cameraWatchJob=scope.launch{
                    delay(5000)
                    if(!runningCamera){
                        val e=IllegalStateException("Camera opened but no frames were received within 5 seconds")
                        val id=pendingStartCommand
                        pendingStartCommand=null
                        camera?.stop();camera=null
                        try{startAgentForeground(false)}catch(_:Throwable){}
                        updateNotification("Beast Agent active • Camera failed")
                        id?.let{client?.sendCommandResult(it,false,error="camera_no_frames")}
                        sendCameraError(e)
                    }
                }
            },
            {t->
                cameraWatchJob?.cancel()
                runningCamera=false
                camera=null
                val id=pendingStartCommand
                pendingStartCommand=null
                try{startAgentForeground(false)}catch(_:Throwable){}
                updateNotification("Beast Agent active • Camera failed")
                id?.let{client?.sendCommandResult(it,false,error="camera_start_failed: "+(t.message ?: t.javaClass.simpleName))}
                sendCameraError(t)
            }
        )
        camera?.start()''';
if(!s.includes(old))throw new Error('camera callback block not found');
s=s.replace(old,neu);
s=s.replace('camera?.stop();camera=null;runningCamera=false','cameraWatchJob?.cancel();camera?.stop();camera=null;runningCamera=false\n        pendingStartCommand=null');
fs.writeFileSync(p,s);console.log('CAMERA_WATCHDOG_PATCHED');