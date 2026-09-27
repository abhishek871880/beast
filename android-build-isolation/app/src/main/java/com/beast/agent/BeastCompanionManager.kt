package com.beast.agent

import android.companion.AssociationRequest
import android.companion.CompanionDeviceManager
import android.content.Context
import android.os.Build
import java.util.concurrent.Executors

object BeastCompanionManager {
    private const val PREFS = "beast"
    private const val ASSOCIATED = "companion_associated"
    private const val ASSOCIATION_ID = "companion_association_id"

    fun isAssociated(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < 33) return false
        val manager = context.getSystemService(CompanionDeviceManager::class.java)
        return manager.myAssociations.any { it.id == associationId(context) }
    }

    fun associationId(context: Context): Int =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getInt(ASSOCIATION_ID, -1)

    fun associate(context: Context, onResult: (Boolean, String) -> Unit) {
        if (Build.VERSION.SDK_INT < 33) {
            onResult(false, "Companion management requires Android 13+")
            return
        }
        val manager = context.getSystemService(CompanionDeviceManager::class.java)
        if (manager.myAssociations.isNotEmpty()) {
            val info = manager.myAssociations.first()
            save(context, info.id)
            onResult(true, "Beast background association is already active")
            return
        }
        try {
            val request = AssociationRequest.Builder()
                .setSelfManaged(true)
                .setDisplayName("Beast Agent")
                .build()
            manager.associate(request, Executors.newSingleThreadExecutor(),
                object : CompanionDeviceManager.Callback() {
                override fun onAssociationPending(chooserLauncher: android.content.IntentSender) {
                    (context as? MainActivity)?.launchCompanionChooser(chooserLauncher)
                }
                override fun onAssociationCreated(associationInfo: android.companion.AssociationInfo) {
                    save(context, associationInfo.id)
                    onResult(true, "Beast background association enabled")
                }
                override fun onFailure(error: CharSequence?) {
                    onResult(false, error?.toString() ?: "Companion association failed")
                }
            })
        } catch (t: Throwable) {
            onResult(false, t.message ?: "Companion association could not be started")
        }
    }

    private fun save(context: Context, id: Int) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putBoolean(ASSOCIATED, true)
            .putInt(ASSOCIATION_ID, id)
            .apply()
    }
}
