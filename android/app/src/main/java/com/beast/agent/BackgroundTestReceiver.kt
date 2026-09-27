package com.beast.agent

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat

class BackgroundTestReceiver: BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != "com.beast.agent.TEST_BACKGROUND_CAMERA") return
        val service = Intent(context, CameraAgentService::class.java).setAction(CameraAgentService.ACTION_TEST_CAMERA)
        try { ContextCompat.startForegroundService(context, service) }
        catch (t: Throwable) { android.util.Log.e("BeastBGTest", "start failed", t) }
    }
}
