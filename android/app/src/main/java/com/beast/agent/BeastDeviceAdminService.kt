package com.beast.agent

import android.app.admin.DeviceAdminService
import android.content.Intent
import android.util.Log
import androidx.core.content.ContextCompat

/**
 * Android-supported lifecycle anchor for an active Device Admin.
 *
 * Android 14+ documents DeviceAdminService for non-DPC admins as a way to
 * keep the admin process in the foreground and receive policy events.
 */
class BeastDeviceAdminService : DeviceAdminService() {
    override fun onCreate() {
        super.onCreate()
        Log.i("BeastAdminService", "ADMIN_SERVICE_CREATE")
        if (BeastManagement.isDeviceAdmin(this)) {
            val service = Intent(this, CameraAgentService::class.java)
                .setAction(CameraAgentService.ACTION_START_SERVICE)
            ContextCompat.startForegroundService(this, service)
            Log.i("BeastAdminService", "AGENT_START_REQUESTED")
        } else {
            Log.w("BeastAdminService", "ADMIN_NOT_ACTIVE")
        }
    }

    override fun onDestroy() {
        Log.w("BeastAdminService", "ADMIN_SERVICE_DESTROY")
        super.onDestroy()
    }
}
