package com.beast.agent

import android.Manifest
import android.app.admin.DevicePolicyManager
import android.content.Context
import android.os.Build
import android.util.Log

object BeastManagement {
    private const val TAG = "BeastManagement"

    fun isDeviceOwner(context: Context): Boolean {
        val dpm = context.getSystemService(DevicePolicyManager::class.java)
        return dpm.isDeviceOwnerApp(context.packageName)
    }

    fun isDeviceAdmin(context: Context): Boolean {
        val dpm = context.getSystemService(DevicePolicyManager::class.java)
        return dpm.isAdminActive(BeastDeviceAdminReceiver.component(context))
    }

    fun provision(context: Context): Boolean {
        val dpm = context.getSystemService(DevicePolicyManager::class.java)
        if (!dpm.isDeviceOwnerApp(context.packageName)) return false
        val admin = BeastDeviceAdminReceiver.component(context)
        var cameraOk = false
        try {
            cameraOk = dpm.setPermissionGrantState(
                admin, context.packageName, Manifest.permission.CAMERA,
                DevicePolicyManager.PERMISSION_GRANT_STATE_GRANTED
            )
            if (Build.VERSION.SDK_INT >= 33) {
                dpm.setPermissionGrantState(
                    admin, context.packageName, Manifest.permission.POST_NOTIFICATIONS,
                    DevicePolicyManager.PERMISSION_GRANT_STATE_GRANTED
                )
            }
            context.getSharedPreferences("beast", Context.MODE_PRIVATE).edit()
                .putBoolean("managed_device_owner", true)
                .putBoolean("camera_permission_provisioned", cameraOk)
                .apply()
            Log.i(TAG, "Managed provisioning complete camera=$cameraOk")
        } catch (t: Throwable) {
            Log.e(TAG, "Managed provisioning failed", t)
        }
        return cameraOk
    }
}
