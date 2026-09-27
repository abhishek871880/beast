const fs=require('fs');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');
s=s.replace('import androidx.lifecycle.LifecycleOwner','import androidx.lifecycle.Lifecycle\\nimport androidx.lifecycle.LifecycleOwner\\nimport androidx.lifecycle.LifecycleRegistry');
s=s.replace('    private var provider: ProcessCameraProvider? = null','    private var provider: ProcessCameraProvider? = null\\n    private val cameraLifecycle = CameraLifecycleOwner()');
s=s.replace('        stopped = false','        stopped = false\\n        cameraLifecycle.start()');
s=s.replace('provider?.bindToLifecycle(owner, selector, analysis)','provider?.bindToLifecycle(cameraLifecycle, selector, analysis)');
s=s.replace('        stopped = true','        stopped = true\\n        cameraLifecycle.stop()');
s=s.replace('}\\n','}\\n\\nprivate class CameraLifecycleOwner : LifecycleOwner {\\n    private val registry = LifecycleRegistry(this)\\n    init { registry.currentState = Lifecycle.State.CREATED }\\n    override val lifecycle: Lifecycle get() = registry\\n    fun start() { registry.currentState = Lifecycle.State.RESUMED }\\n    fun stop() { registry.currentState = Lifecycle.State.DESTROYED }\\n}\\n',1);
fs.writeFileSync(p,s);console.log('CUSTOM_LIFECYCLE_ADDED');