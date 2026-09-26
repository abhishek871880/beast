package com.beast.agent

import android.app.admin.DeviceAdminReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.util.Log

class BeastDeviceAdminReceiver : DeviceAdminReceiver() {
    companion object {
        private const val TAG = "BeastDeviceAdmin"
        fun component(context: Context) =
            ComponentName(context, BeastDeviceAdminReceiver::class.java)
    }

    override fun onEnabled(context: Context, intent: Intent) {
        Log.i(TAG, "Beast device admin enabled")
        BeastManagement.provision(context)
    }

    override fun onProfileProvisioningComplete(context: Context, intent: Intent) {
        Log.i(TAG, "Beast profile provisioning complete")
        BeastManagement.provision(context)
    }
}
