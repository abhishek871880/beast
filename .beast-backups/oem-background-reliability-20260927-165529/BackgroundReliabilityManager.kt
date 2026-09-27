package com.beast.agent

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings

object BackgroundReliabilityManager {
    data class State(
        val manufacturer: String,
        val adapter: String,
        val dozeExempt: Boolean,
        val deviceAdmin: Boolean,
        val deviceOwner: Boolean,
        val fgsReady: Boolean
    )

    data class Action(val title: String, val detail: String, val intent: Intent)

    fun state(context: Context): State {
        val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        val admin = BeastManagement.isDeviceAdmin(context)
        val owner = BeastManagement.isDeviceOwner(context)
        val m = Build.MANUFACTURER.lowercase()
        val adapter = when {
            m.contains("samsung") -> "Samsung"
            m.contains("xiaomi") || m.contains("redmi") || m.contains("poco") -> "Xiaomi / HyperOS"
            m.contains("oppo") -> "OPPO / ColorOS"
            m.contains("realme") -> "realme"
            m.contains("vivo") || m.contains("iqoo") -> "vivo / iQOO"
            m.contains("huawei") || m.contains("honor") -> "Huawei / HONOR"
            m.contains("tecno") || m.contains("transsion") -> "Transsion / TECNO"
            m.contains("infinix") -> "Transsion / Infinix"
            m.contains("itel") -> "Transsion / itel"
            else -> "Generic Android"
        }
        return State(
            Build.MANUFACTURER + " " + Build.MODEL,
            adapter,
            Build.VERSION.SDK_INT < 23 || pm.isIgnoringBatteryOptimizations(context.packageName),
            admin,
            owner,
            admin || owner || Build.VERSION.SDK_INT < 34
        )
    }

    fun actions(context: Context): List<Action> {
        val manufacturer = Build.MANUFACTURER.lowercase()
        val out = mutableListOf<Action>()
        fun add(title: String, detail: String, component: String) {
            val parts = component.split("/")
            if (parts.size != 2) return
            val intent = Intent().setComponent(ComponentName(parts[0], parts[1]))
            if (context.packageManager.resolveActivity(intent, 0) != null) {
                out.add(Action(title, detail, intent))
            }
        }
        when {
            manufacturer.contains("tecno") || manufacturer.contains("transsion") ||
            manufacturer.contains("infinix") || manufacturer.contains("itel") -> {
                add("Auto-start management", "Allow Beast to start and reconnect automatically.",
                    "com.transsion.phonemaster/com.transsion.phonemaster.startupmanager.StartupManagerActivity")
                add("Auto-start management", "Allow Beast to start and reconnect automatically.",
                    "com.transsion.security/com.transsion.security.autostart.AutoStartActivity")
                add("Auto-start management", "Allow Beast to start and reconnect automatically.",
                    "com.transsion.phonemaster/com.cyin.himgr.autostart.AutoStartActivity")
                add("Phone Master", "Open Transsion background and power controls.",
                    "com.transsion.phonemaster/com.transsion.phonemaster.main.MainActivity")
            }
            manufacturer.contains("samsung") -> {
                add("Never sleeping apps", "Add Beast to Samsung's never-sleep list.",
                    "com.samsung.android.lool/com.samsung.android.sm.ui.battery.BatteryActivity")
                add("Battery protection", "Review Samsung background battery controls.",
                    "com.samsung.android.lool/com.samsung.android.sm.battery.ui.BatteryActivity")
            }
            manufacturer.contains("xiaomi") || manufacturer.contains("redmi") || manufacturer.contains("poco") -> {
                add("Auto-start", "Allow Beast to start automatically.",
                    "com.miui.securitycenter/com.miui.permcenter.autostart.AutoStartManagementActivity")
                add("Battery saver", "Set Beast to No restrictions.",
                    "com.miui.powerkeeper/com.miui.powerkeeper.ui.HiddenAppsConfigActivity")
            }
            manufacturer.contains("oppo") || manufacturer.contains("realme") -> {
                add("Auto-start", "Allow Beast to start automatically.",
                    "com.coloros.safecenter/com.coloros.safecenter.startupapp.StartupAppListActivity")
                add("Startup manager", "Allow Beast to start in the background.",
                    "com.oplus.safecenter/com.oplus.safecenter.startupapp.StartupAppListActivity")
                add("Battery management", "Review unrestricted background activity.",
                    "com.coloros.safecenter/com.coloros.safecenter.appfrozen.AppFrozenActivity")
            }
            manufacturer.contains("vivo") || manufacturer.contains("iqoo") -> {
                add("Auto-start", "Allow Beast to start automatically.",
                    "com.vivo.permissionmanager/com.vivo.permissionmanager.activity.BgStartUpManagerActivity")
                add("Background power", "Review vivo background power management.",
                    "com.iqoo.secure/com.iqoo.secure.ui.phoneoptimize.AddWhiteListActivity")
            }
            manufacturer.contains("huawei") || manufacturer.contains("honor") -> {
                add("App launch", "Allow Beast to launch and run in the background.",
                    "com.huawei.systemmanager/com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity")
                add("Protected apps", "Protect Beast from background cleanup.",
                    "com.huawei.systemmanager/com.huawei.systemmanager.optimize.process.ProtectActivity")
            }
        }
        if (Build.VERSION.SDK_INT >= 23) {
            out.add(Action(
                "Android battery optimization",
                "Use the standard Android unrestricted-use screen.",
                Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS)
                    .setData(Uri.parse("package:" + context.packageName))
            ))
        }
        out.add(Action(
            "Beast app battery settings",
            "Open Android's per-app battery/background settings.",
            Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
                .setData(Uri.parse("package:" + context.packageName))
        ))
        return out.distinctBy { it.intent.component?.flattenToString() ?: it.intent.action + "|" + it.title }
    }

    fun openBest(context: Context): String {
        for (action in actions(context)) {
            try {
                context.startActivity(action.intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                return action.title
            } catch (_: Throwable) {}
        }
        return "Android settings"
    }
}
