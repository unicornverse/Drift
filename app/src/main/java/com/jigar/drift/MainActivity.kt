package com.jigar.drift

import android.annotation.SuppressLint
import android.app.Activity
import android.graphics.Color
import android.media.AudioManager
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebView
import android.webkit.WebViewClient

/** Shows the game (assets/index.html) full screen. The game itself is written in web/ and built into that one file. */
class MainActivity : Activity() {
    private lateinit var web: WebView

    private lateinit var haptics: Haptics

    /** What the game can call. */
    inner class Native {
        /** A feeling by its name, see Haptics. Returns at once. */
        @JavascriptInterface
        fun buzz(kind: String) = haptics.play(kind)

        /** True only in the test app built from Android Studio (a debug build): the game then opens everything. A Play Store build says no. */
        @JavascriptInterface
        fun all(): Boolean = (applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0

        /** Was this version of the game already made ready on this phone (web/ready.js)? The note lies in the code cache, beside the programs of the graphics chip: Android throws both away together. */
        @JavascriptInterface
        fun known(id: String): Boolean = runCatching { java.io.File(codeCacheDir, "ready").readText() == id }.getOrDefault(false)

        @JavascriptInterface
        fun learned(id: String) { runCatching { java.io.File(codeCacheDir, "ready").writeText(id) } }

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
        haptics = Haptics(applicationContext)
        volumeControlStream = AudioManager.STREAM_MUSIC // the volume keys always change the game, also while it is silent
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
            // Android 15 may slow a view down when it thinks little moves. A game wants the full rate
            if (Build.VERSION.SDK_INT >= 35) requestedFrameRate = View.REQUESTED_FRAME_RATE_CATEGORY_HIGH
            // the page draws the whole game: it must never be treated as something in the background while it is seen
            setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true)
            isVerticalScrollBarEnabled = false
            isHorizontalScrollBarEnabled = false
            // if the system throws the page away to save memory, start again instead of closing the app
            webViewClient = object : WebViewClient() {
                override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                    if (!isFinishing && !isDestroyed) recreate()
                    return true
                }
            }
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

    override fun onPause() { haptics.stop(); web.onPause(); super.onPause() }
    override fun onResume() { super.onResume(); web.onResume() }
    override fun onDestroy() { web.destroy(); haptics.close(); super.onDestroy() }
}
