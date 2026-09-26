const fs=require('fs');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');
s=s.replace('import java.util.concurrent.atomic.AtomicLong','import java.util.concurrent.atomic.AtomicLong\\nimport android.util.Log');
s=s.replace('    private val lastSent=AtomicLong(0)','    private val lastSent=AtomicLong(0)\\n    private val frames=AtomicLong(0)');
s=s.replace('                            onFrame(jpeg,image.width,image.height)','                            val n=frames.incrementAndGet()\\n                            if(n==1 || n%30L==0L) Log.i("BeastCamera","FRAME_OK #"+n+" "+image.width+"x"+image.height+" jpeg="+jpeg.size)\\n                            onFrame(jpeg,image.width,image.height)');
s=s.replace('                onStarted()','                Log.i("BeastCamera","CAMERA_BOUND facing="+facing)\\n                onStarted()');
fs.writeFileSync(p,s);console.log('CAMERA_LOGS_ADDED');