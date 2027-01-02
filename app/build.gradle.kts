import java.util.concurrent.TimeUnit

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
}

kotlin {
    compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) }
}

android {
    namespace = "com.jigar.drift"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.jigar.drift"
        minSdk = 26
        targetSdk = 35
        versionCode = 52
        versionName = "5.15.0"
        manifestPlaceholders["appName"] = "Drift"
    }

    /* tools/debug.keystore (never in git): the home PC's debug key, so any PC builds updates the phone accepts. */
    signingConfigs { getByName("debug") { rootProject.file("tools/debug.keystore").takeIf { it.exists() }?.let { storeFile = it } } }

    buildTypes {
        debug {
            /* gradlew assembleDebug -Pdrifttest: a separate "Drift test" app, for a PC whose debug key is not the one on the phone. It installs beside Drift and never touches its scores. */
            if (project.hasProperty("drifttest")) { applicationIdSuffix = ".test"; versionNameSuffix = "-test"; manifestPlaceholders["appName"] = "Drift test" }
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            // Draft build: signed with the debug key so it installs. Replace before any Play upload.
            signingConfig = signingConfigs.getByName("debug")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

// No libraries: one activity that shows the game in assets/index.html.

// ── Wireless dev loop (same as MinimalLauncher) ───────────────────────────────────────────────
// tools\build-watch.bat watches for flags in tools\: install.flag, rebuild.flag, release.flag, screencap.flag.
fun adbExe(): String {
    val sdk = rootProject.file("local.properties").takeIf { it.exists() }?.readLines()?.firstOrNull { it.startsWith("sdk.dir=") }
        ?.substringAfter("=")?.replace("\\:", ":")?.replace("\\\\", "\\") ?: System.getenv("ANDROID_HOME")
    return "$sdk/platform-tools/adb.exe"
}
val adbLog = rootProject.file("tools/adb-out.txt")
fun adbRun(args: List<String>, log: java.io.File) {
    runCatching {
        // Into a file, never a pipe: the first adb starts a server that keeps the pipe open, and the build would wait for ever.
        val tmp = File.createTempFile("adb", ".txt")
        val p = ProcessBuilder(listOf(adbExe()) + args).redirectErrorStream(true).redirectOutput(tmp).start()
        val done = p.waitFor(150, TimeUnit.SECONDS)
        if (!done) p.destroyForcibly()
        log.appendText("$ adb ${args.joinToString(" ")}\n${tmp.readText()}${if (done) "" else "\nSTOPPED after 150 s"}\n")
    }.onFailure { log.appendText("$ adb ${args.joinToString(" ")}\nFAILED: ${it.message}\n") }
}

// After installing, open the game on the phone.
tasks.register("launchApp") {
    mustRunAfter("installDebug", "installRelease", "aotCompile")
    doLast { adbRun(listOf("shell", "am", "start", "-n", "com.jigar.drift/.MainActivity"), adbLog) }
}
tasks.matching { it.name == "installDebug" }.configureEach { finalizedBy("launchApp") }

// Release builds run on the phone: R8-optimised and compiled ahead of time, so they are smooth from the first frame.
tasks.register("aotCompile") {
    mustRunAfter("installRelease")
    doLast {
        adbLog.writeText("")
        adbRun(listOf("shell", "cmd", "package", "compile", "-m", "speed", "-f", "com.jigar.drift"), adbLog)
    }
}
tasks.matching { it.name == "assembleRelease" }.configureEach { finalizedBy("installRelease", "aotCompile", "launchApp") }

// tools\screencap.flag: each line runs as `adb shell <line>`, then the screen is saved to tools\screen.png.
val screencapFlag = rootProject.file("tools/screencap.flag")
tasks.register("screencap") {
    onlyIf { screencapFlag.exists() }
    mustRunAfter("launchApp")
    doLast {
        fun run(cmd: List<String>, out: java.io.File? = null) {
            val pb = ProcessBuilder(cmd).redirectErrorStream(out == null)
            if (out != null) pb.redirectOutput(out) else pb.redirectOutput(ProcessBuilder.Redirect.DISCARD)
            runCatching { pb.start().waitFor() }
        }
        for (line in screencapFlag.readLines().map { it.trim() }.filter { it.isNotEmpty() }) {
            run(listOf(adbExe(), "shell") + line.split(" "))
            Thread.sleep(1200)
        }
        run(listOf(adbExe(), "exec-out", "screencap", "-p"), rootProject.file("tools/screen.png"))
        run(listOf(adbExe(), "logcat", "-d", "-b", "crash", "-t", "120"), rootProject.file("tools/crash.txt"))
        screencapFlag.delete()
    }
}
tasks.matching { it.name == "assembleDebug" || it.name == "installDebug" }.configureEach { finalizedBy("screencap") }

// tools\adb.flag: each line runs as `adb <line>` after any build; output in tools\adb-out.txt.
val adbFlag = rootProject.file("tools/adb.flag")
tasks.register("adbCmds") {
    onlyIf { adbFlag.exists() }
    mustRunAfter("aotCompile", "installRelease", "installDebug", "launchApp")
    doLast {
        adbFlag.readLines().map { it.trim() }.filter { it.isNotEmpty() }.forEach { adbRun(it.split(" "), adbLog) }
        adbFlag.delete()
    }
}
tasks.matching { it.name in setOf("assembleDebug", "installDebug", "assembleRelease") }.configureEach { finalizedBy("adbCmds") }
