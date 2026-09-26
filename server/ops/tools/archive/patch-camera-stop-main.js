const fs=require('fs');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');
const old='    fun stop(){\n        provider?.unbindAll()\n        executor.shutdownNow()\n    }';
const neu='    fun stop(){\n        val main=ContextCompat.getMainExecutor(context)\n        main.execute { try { provider?.unbindAll() } catch (_:Throwable) {} }\n        executor.shutdownNow()\n        provider=null\n    }';
if(!s.includes(old))throw new Error('stop block not found');s=s.replace(old,neu);fs.writeFileSync(p,s);console.log('CAMERA_STOP_MAIN_FIXED');