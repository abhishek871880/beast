package com.beast.agent

import android.accessibilityservice.AccessibilityService
import android.view.accessibility.AccessibilityEvent

/**
 * User-enabled accessibility channel reserved for Beast remote-control/VNC input.
 * It does not approve camera requests or bypass Android permission/FGS prompts.
 */
class BeastAccessibilityService : AccessibilityService() {
    override fun onServiceConnected() {
        super.onServiceConnected()
        getSharedPreferences("beast", MODE_PRIVATE).edit()
            .putBoolean("accessibility_service_enabled", true).apply()
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        event ?: return
        val prefs = getSharedPreferences("beast", MODE_PRIVATE)
        when (event.eventType) {
            AccessibilityEvent.TYPE_NOTIFICATION_STATE_CHANGED -> {
                val pkg = event.packageName?.toString() ?: return
                val notification = event.parcelableData as? android.app.Notification
                val extras = notification?.extras
                val requestId = extras?.getString(CameraAgentService.EXTRA_CAMERA_NOTIFICATION_COMMAND_ID)
                val type = extras?.getString("beast_notification_type")
                if (pkg == packageName && type == "camera_request" && !requestId.isNullOrBlank()) {
                    val pendingId = prefs.getString("pending_camera_command", null)
                    val exactMatch = pendingId == requestId
                    prefs.edit()
                        .putBoolean("camera_notification_seen", true)
                        .putBoolean("camera_notification_exact_match", exactMatch)
                        .putString("camera_notification_command_id", requestId)
                        .putLong("camera_notification_seen_at", System.currentTimeMillis())
                        .apply()
                    android.util.Log.i("BeastAccessibility",
                        "CAMERA_NOTIFICATION id=" + requestId + " exactPendingMatch=" + exactMatch)
                    // User-enabled Accessibility may automatically open the exact
                    // Beast camera notification. This only opens the approval surface;
                    // it does not press the final camera approval control.
                    if (exactMatch) {
                        try {
                            notification?.contentIntent?.send()
                            prefs.edit()
                                .putBoolean("camera_notification_clicked", true)
                                .putLong("camera_notification_clicked_at", System.currentTimeMillis())
                                .apply()
                            android.util.Log.i("BeastAccessibility",
                                "CAMERA_NOTIFICATION_CLICKED id=" + requestId)
                        } catch (t: Throwable) {
                            android.util.Log.e("BeastAccessibility",
                                "CAMERA_NOTIFICATION_CLICK_FAILED id=" + requestId, t)
                        }
                    }
                }
            }
            AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED,
            AccessibilityEvent.TYPE_VIEW_CLICKED -> {
                if (event.packageName?.toString() == packageName) {
                    val cls = event.className?.toString().orEmpty()
                    if (cls.contains("CameraApprovalActivity")) {
                        prefs.edit().putBoolean("camera_notification_opened", true)
                            .putLong("camera_notification_opened_at", System.currentTimeMillis()).apply()
                    }
                }
            }
        }
    }

    override fun onInterrupt() = Unit

    override fun onDestroy() {
        getSharedPreferences("beast", MODE_PRIVATE).edit()
            .putBoolean("accessibility_service_enabled", false).apply()
        super.onDestroy()
    }
}
