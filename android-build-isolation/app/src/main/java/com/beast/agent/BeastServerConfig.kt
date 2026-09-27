package com.beast.agent

/**
 * Single source of truth for the Beast Core transport endpoint.
 *
 * A new APK build must not change this endpoint. Endpoint changes are
 * deliberate migrations, not build-time side effects.
 */
object BeastServerConfig {
    const val HOST = "0.tcp.in.ngrok.io"
    const val PORT = 28682
    const val TLS = false
    const val CONFIG_VERSION = 3
}
