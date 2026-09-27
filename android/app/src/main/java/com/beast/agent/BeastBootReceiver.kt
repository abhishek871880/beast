package com.beast.agent

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat

class BeastBootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED &&
            intent.action != Intent.ACTION_LOCKED_BOOT_COMPLETED &&
            intent.action != Intent.ACTION_MY_PACKAGE_REPLACED) return
        if (!BeastManagement.isDeviceOwner(context) && !BeastManagement.isDeviceAdmin(context)) return
        BeastManagement.provision(context)
        val service = Intent(context, CameraAgentService::class.java)
            .setAction(CameraAgentService.ACTION_START_SERVICE)
        ContextCompat.startForegroundService(context, service)
    }
}
