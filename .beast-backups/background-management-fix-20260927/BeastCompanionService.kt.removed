package com.beast.agent

import android.companion.CompanionDeviceService
import android.companion.AssociationInfo
import android.companion.DevicePresenceEvent
import android.content.Intent
import android.util.Log
import androidx.core.content.ContextCompat

class BeastCompanionService : CompanionDeviceService() {
    override fun onDevicePresenceEvent(event: DevicePresenceEvent) {
        Log.i("BeastCompanion", "Presence event=" + event.event + " association=" + event.associationId)
        when(event.event) {
            DevicePresenceEvent.EVENT_SELF_MANAGED_APPEARED,
            DevicePresenceEvent.EVENT_BLE_APPEARED,
            DevicePresenceEvent.EVENT_BT_CONNECTED -> startAgent()
        }
    }

    override fun onDeviceAppeared(associationInfo: AssociationInfo) {
        Log.i("BeastCompanion", "Companion appeared: " + associationInfo.id)
        startAgent()
    }

    override fun onDeviceDisappeared(associationInfo: AssociationInfo) {
        Log.i("BeastCompanion", "Companion disappeared: ${associationInfo.id}")
    }

    private fun startAgent() {
        val intent = Intent(this, CameraAgentService::class.java)
            .setAction(CameraAgentService.ACTION_START_SERVICE)
        ContextCompat.startForegroundService(this, intent)
    }
}
