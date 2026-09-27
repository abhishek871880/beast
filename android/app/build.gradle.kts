plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("com.google.protobuf")
}

android {
    namespace = "com.beast.agent"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.beast.agent"
        minSdk = 26
        targetSdk = 36
        versionCode = 22
        versionName = "0.5.17-camera-fgs-prewarm-diagnostics"
        ndk { abiFilters += listOf("arm64-v8a") }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_21
        targetCompatibility = JavaVersion.VERSION_21
    }
}

kotlin { jvmToolchain(21) }

protobuf {
    protoc { artifact = "com.google.protobuf:protoc:4.31.1" }
    plugins { create("grpc") { artifact = "io.grpc:protoc-gen-grpc-java:1.75.0" } }
    generateProtoTasks {
        all().configureEach {
            builtins { create("java") { option("lite") } }
            plugins { create("grpc") { option("lite") } }
        }
    }
}

dependencies {
    implementation("io.grpc:grpc-okhttp:1.75.0")
    implementation("io.grpc:grpc-protobuf-lite:1.75.0")
    implementation("io.grpc:grpc-stub:1.75.0")
    implementation("com.google.protobuf:protobuf-javalite:4.31.1")
    implementation("com.google.zxing:core:3.5.3")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.10.2")
    implementation("androidx.activity:activity:1.13.0")
    implementation("androidx.lifecycle:lifecycle-service:2.9.2")
    implementation("androidx.camera:camera-camera2:1.6.2")
    implementation("androidx.camera:camera-core:1.6.2")
    implementation("androidx.camera:camera-lifecycle:1.6.2")
    implementation("androidx.camera:camera-view:1.6.2")
    implementation("io.github.webrtc-sdk:android:150.7871.01")
}



