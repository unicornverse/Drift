package com.jigar.drift

import android.annotation.SuppressLint
import android.app.Activity
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebView

/** Shows the game (assets/index.html) full screen. The game itself is written in web/ and built into that one file. */
class MainActivity : Activity() {
    private lateinit var web: WebView

    /** Called from the game. Short, crisp taps: a different feel for a near miss, a star and a hit. */
    inner class Native {
        private val v = getSystemService(Vibrator::class.java)

        @JavascriptInterface
        fun buzz(kind: String) {
            if (v == null || !v.hasVibrator()) return
            val fx = when (kind) {
                "tick" -> VibrationEffect.createOneShot(9, 90)
                "chain" -> VibrationEffect.createOneShot(14, 150)
                "soft" -> VibrationEffect.createOneShot(26, 120)
                // one feeling for the trick of each character
                "leap" -> VibrationEffect.createWaveform(longArrayOf(0, 8, 40, 16), intArrayOf(0, 90, 0, 160), -1)
                "bite" -> VibrationEffect.createWaveform(longArrayOf(0, 16, 30, 26), intArrayOf(0, 200, 0, 230), -1)
                "shell" -> VibrationEffect.createOneShot(18, 110)
                "melt" -> VibrationEffect.createOneShot(6, 60)
                "burst" -> VibrationEffect.createWaveform(longArrayOf(0, 40, 20, 20, 20, 10), intArrayOf(0, 255, 0, 150, 0, 70), -1)
                "tongue" -> VibrationEffect.createWaveform(longArrayOf(0, 6, 25, 14), intArrayOf(0, 80, 0, 190), -1)
                "ghost" -> VibrationEffect.createOneShot(9, 70)
                "tie" -> VibrationEffect.createWaveform(longArrayOf(0, 6, 20, 6, 20, 6, 20, 24), intArrayOf(0, 80, 0, 100, 0, 120, 0, 200), -1)
                "hit" -> VibrationEffect.createWaveform(longArrayOf(0, 45, 40, 80), intArrayOf(0, 255, 0, 170), -1)
                else -> VibrationEffect.createWaveform(longArrayOf(0, 18, 30, 22, 30, 90), intArrayOf(0, 120, 0, 170, 0, 255), -1)
            }
            runCatching { v.vibrate(fx) }
        }

        /** Opens Android's own share sheet with the picture of the run. Nothing is sent until the player picks an app. */
        @JavascriptInterface
        fun share(png: String, text: String) {
            val file = java.io.File(cacheDir, SharePicture.NAME)
            runCatching { file.writeBytes(android.util.Base64.decode(png, android.util.Base64.DEFAULT)) }.onFailure { return }
            val uri = android.net.Uri.parse("content://$packageName.share/${SharePicture.NAME}")
            val send = android.content.Intent(android.content.Intent.ACTION_SEND).setType("image/png")
                .putExtra(android.content.Intent.EXTRA_STREAM, uri).putExtra(android.content.Intent.EXTRA_TEXT, text)
                .addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION)
            send.clipData = android.content.ClipData.newRawUri(null, uri)
            runOnUiThread { runCatching { startActivity(android.content.Intent.createChooser(send, null)) } }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        // the fastest screen mode at the current resolution (90 or 120 Hz where the phone has it)
        @Suppress("DEPRECATION") val screen = windowManager.defaultDisplay
        screen.supportedModes.filter { it.physicalWidth == screen.mode.physicalWidth && it.physicalHeight == screen.mode.physicalHeight }
            .maxByOrNull { it.refreshRate }?.let { best -> window.attributes = window.attributes.apply { preferredDisplayModeId = best.modeId } }
        // draw behind the camera cutout too, so there is no black strip at the top
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false)
            window.attributes = window.attributes.apply { layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS }
        } else if (Build.VERSION.SDK_INT >= 28) {
            window.attributes = window.attributes.apply { layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES }
        }
        web = WebView(this).apply {
            setBackgroundColor(Color.rgb(244, 69, 42))
            overScrollMode = View.OVER_SCROLL_NEVER
            isHapticFeedbackEnabled = false
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true // best score
            settings.mediaPlaybackRequiresUserGesture = false
            settings.textZoom = 100
            addJavascriptInterface(Native(), "Native")
            loadUrl("file:///android_asset/index.html")
        }
        setContentView(web)
        if (Build.VERSION.SDK_INT >= 33) onBackInvokedDispatcher.registerOnBackInvokedCallback(0) { back() }
    }

    private fun back() = web.evaluateJavascript("window.onBack ? onBack() : false") { if (it != "true") finish() }

    @Deprecated("Used below Android 13")
    override fun onBackPressed() = back()

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (!hasFocus) return
        if (Build.VERSION.SDK_INT >= 30) window.insetsController?.run {
            hide(WindowInsets.Type.systemBars())
            systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        } else @Suppress("DEPRECATION") {
            window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
        }
    }

    override fun onPause() { web.onPause(); super.onPause() }
    override fun onResume() { super.onResume(); web.onResume() }
    override fun onDestroy() { web.destroy(); super.onDestroy() }
}
