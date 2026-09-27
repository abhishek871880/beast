package com.beast.agent

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Button
import androidx.core.content.ContextCompat

/**
 * User-mediated camera approval surface launched from the Beast notification.
 *
 * This activity deliberately requires an explicit user tap before the existing
 * CameraAgentService is asked to prepare/start the camera. It is the supported
 * Android background-camera fallback; Accessibility is not used to silently
 * activate the camera.
 */
class CameraApprovalActivity : Activity() {
    private var commandId: String? = null

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        commandId = intent.getStringExtra(CameraAgentService.EXTRA_COMMAND_ID)
        buildUi()
    }

    private fun buildUi() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 48, 48, 48)
        }
        val title = TextView(this).apply {
            text = "Beast camera request"
            textSize = 24f
        }
        val detail = TextView(this).apply {
            text = "An administrator-approved camera session is waiting.\n\nTap Approve to let Beast prepare its existing foreground service and start the camera."
            textSize = 17f
            setPadding(0, 24, 0, 32)
        }
        val approve = Button(this).apply {
            text = "Approve camera"
            setOnClickListener { approveCamera() }
        }
        val deny = Button(this).apply {
            text = "Deny"
            setOnClickListener { denyCamera() }
        }
        root.addView(title)
        root.addView(detail)
        root.addView(approve)
        root.addView(deny)
        setContentView(root)
    }

    private fun approveCamera() {
        val id = commandId ?: return finish()
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            finish()
            return
        }
        getSharedPreferences("beast", MODE_PRIVATE).edit()
            .putBoolean("app_visible", true)
            .apply()
        val service = Intent(this, CameraAgentService::class.java)
            .setAction(CameraAgentService.ACTION_PREPARE_CAMERA_FGS)
        startService(service)
        startService(Intent(this, CameraAgentService::class.java)
            .setAction(CameraAgentService.ACTION_CONFIRM_CAMERA)
            .putExtra(CameraAgentService.EXTRA_COMMAND_ID, id))
        finish()
    }

    private fun denyCamera() {
        commandId?.let {
            startService(Intent(this, CameraAgentService::class.java)
                .setAction(CameraAgentService.ACTION_DENY_CAMERA)
                .putExtra(CameraAgentService.EXTRA_COMMAND_ID, it))
        }
        finish()
    }
}
