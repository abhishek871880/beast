package com.beast.agent

import android.accessibilityservice.AccessibilityService
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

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
        // VNC/input handling will be added here through explicit remote-control commands.
    }

    override fun onInterrupt() = Unit

    override fun onDestroy() {
        getSharedPreferences("beast", MODE_PRIVATE).edit()
            .putBoolean("accessibility_service_enabled", false).apply()
        super.onDestroy()
    }
}
