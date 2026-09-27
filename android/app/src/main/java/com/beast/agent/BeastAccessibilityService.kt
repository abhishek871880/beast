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
                val text = event.text?.joinToString(" ") ?: ""
                val extras = event.parcelableData as? android.app.Notification
                val title = extras?.extras?.getCharSequence("android.title")?.toString().orEmpty()
                val body = extras?.extras?.getCharSequence("android.text")?.toString().orEmpty()
                if (pkg == packageName && (text + " " + title + " " + body).contains("camera", true)) {
                    prefs.edit().putBoolean("camera_notification_seen", true)
                        .putLong("camera_notification_seen_at", System.currentTimeMillis()).apply()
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
