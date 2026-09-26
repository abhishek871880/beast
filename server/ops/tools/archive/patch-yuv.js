const fs=require('fs');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');const marker='    private fun yuv420ToNv21';const fn=`    private fun copyPlane(plane:ImageProxy.PlaneProxy,width:Int,height:Int,out:ByteArray,outOffset:Int,step:Int){
        val buffer=plane.buffer
        val rowStride=plane.rowStride
        val pixelStride=plane.pixelStride
        var dst=outOffset
        for(row in 0 until height){
            val base=row*rowStride
            for(col in 0 until width){
                out[dst]=buffer.get(base+col*pixelStride)
                dst+=step
            }
        }
    }

`;if(!s.includes('private fun copyPlane'))s=s.replace(marker,fn+marker);fs.writeFileSync(p,s);console.log('YUV_HELPER_ADDED');