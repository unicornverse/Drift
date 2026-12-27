package com.jigar.drift

import android.annotation.TargetApi
import android.content.Context
import android.media.AudioAttributes
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.SystemClock
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.VibrationEffect.Composition.PRIMITIVE_CLICK
import android.os.VibrationEffect.Composition.PRIMITIVE_LOW_TICK
import android.os.VibrationEffect.Composition.PRIMITIVE_QUICK_FALL
import android.os.VibrationEffect.Composition.PRIMITIVE_QUICK_RISE
import android.os.VibrationEffect.Composition.PRIMITIVE_SLOW_RISE
import android.os.VibrationEffect.Composition.PRIMITIVE_THUD
import android.os.VibrationEffect.Composition.PRIMITIVE_TICK
import android.os.Vibrator

/**
 * Everything the player feels. The game says a word ("crash"), this turns it into the best thing the phone can do:
 * the crisp ready-made touches of newer phones, or a hand-tuned pattern on the others.
 * It works on its own thread, so the game never waits. A stronger feeling always wins over a weaker one, and small ones never pile up into a buzz.
 */
class Haptics(context: Context) {
    /** One ready-made touch: which, how strong (0..1), and how many milliseconds after the one before. */
    private class Touch(val id: Int, val scale: Float, val delay: Int = 0)

    /**
     * rank: a running feeling is only replaced by one of the same or a higher rank.
     * wave: pairs of milliseconds and strength (0..255), for phones without the ready-made touches.
     * touches: the same feeling for newer phones, null where the pattern is always the better one.
     */
    private class Feel(val rank: Int, val wave: IntArray, val touches: List<Touch>?) {
        val length: Long get() { var ms = 0; for (i in wave.indices step 2) ms += wave[i]; return ms.toLong() }
    }

    private val vibrator: Vibrator? = context.getSystemService(Vibrator::class.java)?.takeIf { it.hasVibrator() }
    private val strengths = vibrator?.hasAmplitudeControl() == true
    private val handler: Handler? = if (vibrator == null) null else Handler(HandlerThread("haptics").apply { start() }.looper)
    private val ready = HashMap<String, VibrationEffect>()
    private var busyUntil = 0L
    private var busyRank = -1
    private var lastSmall = 0L
    private var lastCoin = 0L
    private var lastBite = 0L
    private var biteRow = 0

    /** Returns at once. Unknown words feel like a light tick. */
    fun play(word: String) {
        handler?.post { runCatching { feel(word) } }
    }

    fun stop() {
        handler?.post { busyUntil = 0L; runCatching { vibrator?.cancel() } }
    }

    fun close() {
        handler?.looper?.quitSafely()
    }

    private fun feel(word: String) {
        val now = SystemClock.uptimeMillis()
        var name = OLD[word] ?: if (word in FEELS) word else "tick"
        if (name == "coin") { // the first coin of a row is felt, the others are only a breath
            val row = now - lastCoin < 400
            if (row && now - lastCoin < 90) return
            lastCoin = now
            if (row) name = "coins"
        }
        if (name == "bite") { // the first three bites of a row are felt whole, then only every fourth
            biteRow = if (now - lastBite < 500) biteRow + 1 else 0
            lastBite = now
            if (biteRow > 2 && biteRow % 4 != 3) name = "bites"
        }
        val f = FEELS.getValue(name)
        if (now < busyUntil && f.rank < busyRank) return
        if (f.rank == 0) {
            if (now - lastSmall < 45) return
            lastSmall = now
        }
        val effect = ready.getOrPut(name) { build(name, f) }
        busyUntil = now + f.length
        busyRank = f.rank
        send(effect)
    }

    private fun send(effect: VibrationEffect) {
        val v = vibrator ?: return
        if (Build.VERSION.SDK_INT >= 33) {
            v.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_MEDIA))
        } else {
            @Suppress("DEPRECATION")
            v.vibrate(effect, GAME)
        }
    }

    /**
     * How strong everything is. The owner did not feel enough with the light touches of 4.4, so a light tick becomes a real click,
     * and the patterns are longer and stronger. Only the coins of a row stay a breath, or they would become one long buzz.
     */
    private fun strong(f: Feel, t: Touch): Touch = when {
        f.rank == 0 && t.scale < 0.3f -> t
        t.id == PRIMITIVE_TICK -> Touch(PRIMITIVE_CLICK, 0.3f + 0.55f * t.scale, t.delay)
        t.id == PRIMITIVE_LOW_TICK -> Touch(PRIMITIVE_CLICK, 0.25f + 0.45f * t.scale, t.delay)
        else -> Touch(t.id, (0.35f + 0.75f * t.scale).coerceAtMost(1f), t.delay)
    }

    private fun strong(wave: IntArray): IntArray {
        val out = wave.copyOf()
        var more = 0
        for (i in out.indices step 2) {
            if (out[i + 1] > 0) {
                val ms = maxOf(12, out[i] * 3 / 2).coerceAtMost(out[i] + 30)
                more += ms - out[i]
                out[i] = ms
                out[i + 1] = minOf(255, 75 + out[i + 1] * 17 / 20)
            } else { // the pauses give back what the beats took, so the rhythm stays with the sound
                val less = minOf(more, maxOf(0, out[i] - 18))
                out[i] -= less
                more -= less
            }
        }
        return out
    }

    private fun build(name: String, f: Feel): VibrationEffect {
        if (Build.VERSION.SDK_INT >= 30 && f.touches != null) compose(f.touches.map { strong(f, it) })?.let { return it }
        if (Build.VERSION.SDK_INT >= 29) when (name) {
            "tick", "ui", "near", "step", "shot", "soap", "poke", "fly" -> return VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK)
            "chain", "bump", "nearer" -> return VibrationEffect.createPredefined(VibrationEffect.EFFECT_HEAVY_CLICK)
        }
        return pattern(strong(f.wave))
    }

    /** Null when this phone does not know every one of the touches. */
    @TargetApi(30)
    private fun compose(touches: List<Touch>): VibrationEffect? {
        // two of them came with Android 12: before that their nearest relative is used
        val ids = IntArray(touches.size) { i ->
            val id = touches[i].id
            if (Build.VERSION.SDK_INT >= 31) id else if (id == PRIMITIVE_THUD) PRIMITIVE_CLICK else if (id == PRIMITIVE_LOW_TICK) PRIMITIVE_TICK else id
        }
        if (vibrator?.areAllPrimitivesSupported(*ids) != true) return null
        val c = VibrationEffect.startComposition()
        touches.forEachIndexed { i, t -> c.addPrimitive(ids[i], t.scale, t.delay) }
        return c.compose()
    }

    private fun pattern(wave: IntArray): VibrationEffect {
        val n = wave.size / 2
        if (strengths) return VibrationEffect.createWaveform(LongArray(n) { wave[it * 2].toLong() }, IntArray(n) { wave[it * 2 + 1] }, -1)
        // a phone that only knows on and off: a weaker part becomes a shorter one
        val times = ArrayList<Long>()
        times.add(0L) // starts with a pause of nothing, then on, off, on, off
        for (i in 0 until n) {
            val ms = wave[i * 2]
            val on = if (wave[i * 2 + 1] == 0) 0 else (ms * wave[i * 2 + 1] / 255).coerceAtLeast(minOf(ms, 7))
            times.add(on.toLong())
            times.add((ms - on).toLong())
        }
        return VibrationEffect.createWaveform(times.toLongArray(), -1)
    }

    private companion object {
        val GAME: AudioAttributes = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()

        val FEELS: Map<String, Feel> = mapOf(
            // small: at most one every 45 ms, and anything else goes over them
            "tick" to Feel(0, intArrayOf(8, 90), listOf(Touch(PRIMITIVE_TICK, 0.5f))),
            "ui" to Feel(0, intArrayOf(7, 70), listOf(Touch(PRIMITIVE_TICK, 0.4f))),
            "coin" to Feel(0, intArrayOf(7, 80), listOf(Touch(PRIMITIVE_TICK, 0.45f))),
            "coins" to Feel(0, intArrayOf(5, 40), listOf(Touch(PRIMITIVE_TICK, 0.2f))),
            "near" to Feel(0, intArrayOf(10, 130), listOf(Touch(PRIMITIVE_TICK, 0.85f))),
            // it has seen you: two quick taps, like a glance
            "lock" to Feel(1, intArrayOf(6, 60, 55, 0, 8, 110), listOf(Touch(PRIMITIVE_TICK, 0.3f), Touch(PRIMITIVE_TICK, 0.6f, 55))),
            "arm" to Feel(1, intArrayOf(12, 40, 60, 0, 12, 60, 45, 0, 14, 90), listOf(Touch(PRIMITIVE_LOW_TICK, 0.4f), Touch(PRIMITIVE_LOW_TICK, 0.6f, 60), Touch(PRIMITIVE_LOW_TICK, 0.9f, 45))),
            "leap" to Feel(1, intArrayOf(12, 60, 14, 170), listOf(Touch(PRIMITIVE_QUICK_RISE, 0.35f), Touch(PRIMITIVE_TICK, 0.8f))),
            "soft" to Feel(1, intArrayOf(22, 90, 14, 40), listOf(Touch(PRIMITIVE_LOW_TICK, 0.9f))),
            "chain" to Feel(1, intArrayOf(13, 150), listOf(Touch(PRIMITIVE_CLICK, 0.6f))),
            // a step of an upgrade bar, a laugh, what danger does when it is yours, a jump away
            "step" to Feel(0, intArrayOf(10, 110), listOf(Touch(PRIMITIVE_TICK, 0.7f))),
            "shot" to Feel(0, intArrayOf(10, 120), listOf(Touch(PRIMITIVE_TICK, 0.75f))),
            "laugh" to Feel(1, intArrayOf(9, 110, 50, 0, 9, 85, 50, 0, 8, 60), listOf(Touch(PRIMITIVE_TICK, 0.7f), Touch(PRIMITIVE_TICK, 0.55f, 55), Touch(PRIMITIVE_TICK, 0.4f, 55))),
            "bounce" to Feel(1, intArrayOf(12, 170, 14, 50), listOf(Touch(PRIMITIVE_CLICK, 0.55f), Touch(PRIMITIVE_TICK, 0.3f, 20))),
            "dash" to Feel(1, intArrayOf(14, 50, 12, 150, 40, 0, 8, 90), listOf(Touch(PRIMITIVE_QUICK_RISE, 0.4f), Touch(PRIMITIVE_TICK, 0.8f), Touch(PRIMITIVE_TICK, 0.45f, 45))),
            "land" to Feel(1, intArrayOf(14, 140, 22, 60), listOf(Touch(PRIMITIVE_CLICK, 0.5f), Touch(PRIMITIVE_LOW_TICK, 0.6f, 15))),
            // two shadows smash: a round knock and the drop that jumps out of it
            "crash" to Feel(2, intArrayOf(20, 230, 14, 90, 26, 0, 8, 110), listOf(Touch(PRIMITIVE_CLICK, 0.9f), Touch(PRIMITIVE_LOW_TICK, 0.7f, 20), Touch(PRIMITIVE_TICK, 0.6f, 35))),
            "ready" to Feel(2, intArrayOf(8, 90, 65, 0, 11, 160), listOf(Touch(PRIMITIVE_TICK, 0.5f), Touch(PRIMITIVE_CLICK, 0.5f, 65))),
            "maw" to Feel(2, intArrayOf(90, 20, 90, 40, 100, 70, 90, 45, 90, 20), listOf(Touch(PRIMITIVE_SLOW_RISE, 0.45f), Touch(PRIMITIVE_THUD, 0.35f))),
            // eating: the mouth opens softly and snaps shut. In a long row most of them are only a light snap
            "bite" to Feel(1, intArrayOf(12, 60, 30, 0, 14, 190), listOf(Touch(PRIMITIVE_LOW_TICK, 0.45f), Touch(PRIMITIVE_CLICK, 0.75f, 32))),
            "bites" to Feel(1, intArrayOf(9, 110), listOf(Touch(PRIMITIVE_TICK, 0.65f))),
            "burp" to Feel(1, intArrayOf(30, 70, 40, 110, 30, 60), listOf(Touch(PRIMITIVE_LOW_TICK, 0.6f), Touch(PRIMITIVE_LOW_TICK, 0.8f, 30), Touch(PRIMITIVE_LOW_TICK, 0.4f, 30))),
            "mine" to Feel(2, intArrayOf(20, 210, 20, 80, 24, 35), listOf(Touch(PRIMITIVE_CLICK, 0.8f), Touch(PRIMITIVE_THUD, 0.4f, 10))),
            "gust" to Feel(1, intArrayOf(24, 40, 24, 80, 30, 40), listOf(Touch(PRIMITIVE_QUICK_RISE, 0.35f), Touch(PRIMITIVE_QUICK_FALL, 0.35f))),
            "gift" to Feel(2, intArrayOf(8, 90, 70, 0, 12, 150), listOf(Touch(PRIMITIVE_TICK, 0.5f), Touch(PRIMITIVE_CLICK, 0.55f, 72))),
            // the next chapter: a short step and a firm one. A chapter beaten: three proud beats with its three notes, and a round end
            "level" to Feel(2, intArrayOf(16, 100, 113, 0, 26, 170), listOf(Touch(PRIMITIVE_LOW_TICK, 0.7f), Touch(PRIMITIVE_CLICK, 0.65f, 115))),
            "levelUp" to Feel(4, intArrayOf(14, 120, 180, 0, 16, 150, 178, 0, 36, 215, 40, 90, 50, 35), listOf(Touch(PRIMITIVE_CLICK, 0.45f), Touch(PRIMITIVE_CLICK, 0.6f, 182), Touch(PRIMITIVE_CLICK, 0.95f, 182), Touch(PRIMITIVE_THUD, 0.45f, 15))),
            "grow" to Feel(3, intArrayOf(60, 25, 60, 55, 60, 100, 40, 150, 30, 0, 26, 220, 40, 60), listOf(Touch(PRIMITIVE_SLOW_RISE, 0.55f), Touch(PRIMITIVE_CLICK, 0.85f), Touch(PRIMITIVE_THUD, 0.4f, 20))),
            "buy" to Feel(3, intArrayOf(8, 90, 45, 0, 8, 110, 60, 0, 20, 200), listOf(Touch(PRIMITIVE_TICK, 0.5f), Touch(PRIMITIVE_TICK, 0.65f, 45), Touch(PRIMITIVE_CLICK, 0.8f, 60))),
            "boost" to Feel(3, intArrayOf(18, 60, 18, 130, 24, 230), listOf(Touch(PRIMITIVE_QUICK_RISE, 0.7f), Touch(PRIMITIVE_CLICK, 0.9f))),
            "shield" to Feel(3, intArrayOf(16, 180, 30, 80, 30, 35), listOf(Touch(PRIMITIVE_CLICK, 0.7f), Touch(PRIMITIVE_QUICK_FALL, 0.5f, 10))),
            // the first five powers: a pop, a crackle, a wave that comes and goes, two boulders, a handful of coins
            "dot" to Feel(3, intArrayOf(24, 240, 30, 0, 12, 110), listOf(Touch(PRIMITIVE_CLICK, 1f), Touch(PRIMITIVE_TICK, 0.6f, 40))),
            "fire" to Feel(3, intArrayOf(26, 230, 22, 0, 10, 170, 26, 0, 9, 120, 34, 0, 8, 80), listOf(Touch(PRIMITIVE_QUICK_RISE, 0.8f), Touch(PRIMITIVE_CLICK, 0.8f), Touch(PRIMITIVE_TICK, 0.7f, 28), Touch(PRIMITIVE_TICK, 0.45f, 38), Touch(PRIMITIVE_TICK, 0.25f, 52))),
            "water" to Feel(3, intArrayOf(40, 40, 40, 90, 50, 150, 50, 90, 60, 35), listOf(Touch(PRIMITIVE_SLOW_RISE, 0.4f), Touch(PRIMITIVE_QUICK_FALL, 0.6f))),
            "stone" to Feel(3, intArrayOf(38, 255, 60, 0, 34, 190, 40, 80, 40, 35), listOf(Touch(PRIMITIVE_CLICK, 1f), Touch(PRIMITIVE_THUD, 1f), Touch(PRIMITIVE_THUD, 0.5f, 50))),
            "gilt" to Feel(3, intArrayOf(7, 90, 32, 0, 7, 110, 32, 0, 8, 140, 32, 0, 8, 170, 36, 0, 16, 230), listOf(Touch(PRIMITIVE_TICK, 0.4f), Touch(PRIMITIVE_TICK, 0.55f, 34), Touch(PRIMITIVE_TICK, 0.7f, 34), Touch(PRIMITIVE_TICK, 0.85f, 34), Touch(PRIMITIVE_CLICK, 0.9f, 40))),
            // the other eleven: frost that sets, jelly that stretches, a ring of knocks, a giggle, an anvil, a blow that builds up,
            // hardly anything, a slow sinking, a shiver, two halves, six rays
            "ice" to Feel(3, intArrayOf(20, 190, 24, 0, 7, 120, 20, 0, 7, 95, 26, 0, 6, 70, 34, 0, 6, 50), listOf(Touch(PRIMITIVE_CLICK, 0.8f), Touch(PRIMITIVE_TICK, 0.6f, 24), Touch(PRIMITIVE_TICK, 0.5f, 20), Touch(PRIMITIVE_TICK, 0.35f, 26), Touch(PRIMITIVE_TICK, 0.25f, 34))),
            "slime" to Feel(3, intArrayOf(30, 150, 40, 60, 40, 30, 30, 90, 24, 150, 40, 40), listOf(Touch(PRIMITIVE_THUD, 0.6f), Touch(PRIMITIVE_QUICK_RISE, 0.5f, 20), Touch(PRIMITIVE_LOW_TICK, 0.8f))),
            "wood" to Feel(3, intArrayOf(16, 200, 36, 0, 9, 100, 36, 0, 9, 115, 36, 0, 10, 130, 36, 0, 12, 150), listOf(Touch(PRIMITIVE_CLICK, 0.8f), Touch(PRIMITIVE_LOW_TICK, 0.5f, 36), Touch(PRIMITIVE_LOW_TICK, 0.6f, 36), Touch(PRIMITIVE_LOW_TICK, 0.75f, 36), Touch(PRIMITIVE_LOW_TICK, 0.9f, 36))),
            "happy" to Feel(3, intArrayOf(10, 120, 50, 0, 10, 150, 50, 0, 10, 120, 50, 0, 16, 200), listOf(Touch(PRIMITIVE_TICK, 0.6f), Touch(PRIMITIVE_TICK, 0.8f, 52), Touch(PRIMITIVE_TICK, 0.6f, 52), Touch(PRIMITIVE_CLICK, 0.8f, 52))),
            "iron" to Feel(3, intArrayOf(24, 255, 16, 120, 20, 0, 12, 140, 30, 70, 40, 35), listOf(Touch(PRIMITIVE_CLICK, 1f), Touch(PRIMITIVE_CLICK, 0.6f, 22), Touch(PRIMITIVE_QUICK_FALL, 0.5f))),
            "angry" to Feel(3, intArrayOf(24, 60, 24, 110, 24, 170, 34, 255, 40, 140, 50, 70, 50, 30), listOf(Touch(PRIMITIVE_QUICK_RISE, 0.9f), Touch(PRIMITIVE_CLICK, 1f), Touch(PRIMITIVE_THUD, 0.8f, 10))),
            "steam" to Feel(3, intArrayOf(40, 30, 50, 60, 60, 80, 60, 45, 60, 20), listOf(Touch(PRIMITIVE_SLOW_RISE, 0.3f), Touch(PRIMITIVE_QUICK_FALL, 0.3f))),
            "sad" to Feel(3, intArrayOf(60, 120, 60, 85, 60, 60, 60, 40, 60, 20), listOf(Touch(PRIMITIVE_QUICK_FALL, 0.6f), Touch(PRIMITIVE_QUICK_FALL, 0.35f, 60))),
            "scared" to Feel(3, intArrayOf(10, 150, 24, 0, 8, 80, 24, 0, 8, 100, 24, 0, 8, 80, 24, 0, 8, 60), listOf(Touch(PRIMITIVE_CLICK, 0.6f), Touch(PRIMITIVE_TICK, 0.4f, 24), Touch(PRIMITIVE_TICK, 0.5f, 24), Touch(PRIMITIVE_TICK, 0.4f, 24), Touch(PRIMITIVE_TICK, 0.3f, 24))),
            "mercury" to Feel(3, intArrayOf(16, 190, 50, 0, 16, 190, 24, 70, 30, 30), listOf(Touch(PRIMITIVE_CLICK, 0.75f), Touch(PRIMITIVE_CLICK, 0.75f, 55), Touch(PRIMITIVE_LOW_TICK, 0.5f, 20))),
            "diamond" to Feel(3, intArrayOf(18, 210, 30, 0, 7, 110, 30, 0, 7, 110, 30, 0, 7, 110, 30, 0, 7, 110, 30, 0, 7, 110), listOf(Touch(PRIMITIVE_CLICK, 0.85f), Touch(PRIMITIVE_TICK, 0.5f, 32), Touch(PRIMITIVE_TICK, 0.5f, 32), Touch(PRIMITIVE_TICK, 0.5f, 32), Touch(PRIMITIVE_TICK, 0.5f, 32), Touch(PRIMITIVE_TICK, 0.5f, 32))),
            "big" to Feel(3, intArrayOf(18, 120, 30, 0, 20, 170, 30, 0, 34, 240), listOf(Touch(PRIMITIVE_QUICK_RISE, 0.8f), Touch(PRIMITIVE_CLICK, 1f))),
            "best" to Feel(3, intArrayOf(12, 120, 80, 0, 14, 170, 80, 0, 30, 240, 40, 60), listOf(Touch(PRIMITIVE_CLICK, 0.5f), Touch(PRIMITIVE_CLICK, 0.7f, 80), Touch(PRIMITIVE_CLICK, 1f, 80), Touch(PRIMITIVE_QUICK_FALL, 0.5f))),
            // a goal is done, a gift whose lid flies off, a secret that floats up, a full set, a heart, one more chance (1200 ms)
            "goalDone" to Feel(3, intArrayOf(9, 90, 66, 0, 10, 120, 65, 0, 24, 200, 30, 60), listOf(Touch(PRIMITIVE_TICK, 0.5f), Touch(PRIMITIVE_TICK, 0.7f, 68), Touch(PRIMITIVE_CLICK, 0.8f, 68), Touch(PRIMITIVE_LOW_TICK, 0.5f, 15))),
            "giftOpen" to Feel(3, intArrayOf(24, 200, 26, 0, 8, 90), listOf(Touch(PRIMITIVE_CLICK, 0.8f), Touch(PRIMITIVE_TICK, 0.5f, 30))),
            // a gift, step by step: your finger on it, it rattles, it hops, and what it was in three grades. The rare one holds its breath first
            "giftTap" to Feel(1, intArrayOf(12, 130), listOf(Touch(PRIMITIVE_CLICK, 0.45f))),
            "giftShake" to Feel(1, intArrayOf(7, 70, 63, 0, 7, 85, 58, 0, 8, 100, 52, 0, 9, 120), listOf(Touch(PRIMITIVE_TICK, 0.35f), Touch(PRIMITIVE_TICK, 0.45f, 65), Touch(PRIMITIVE_TICK, 0.55f, 60), Touch(PRIMITIVE_TICK, 0.65f, 55))),
            "giftHop" to Feel(1, intArrayOf(12, 110, 12, 40), listOf(Touch(PRIMITIVE_LOW_TICK, 0.7f))),
            "reveal1" to Feel(3, intArrayOf(11, 120), listOf(Touch(PRIMITIVE_TICK, 0.7f))),
            "reveal2" to Feel(3, intArrayOf(9, 90, 81, 0, 10, 115, 80, 0, 24, 180, 30, 50), listOf(Touch(PRIMITIVE_TICK, 0.5f), Touch(PRIMITIVE_TICK, 0.65f, 85), Touch(PRIMITIVE_CLICK, 0.75f, 85))),
            "reveal3" to Feel(4, intArrayOf(12, 90, 338, 0, 7, 70, 68, 0, 7, 85, 68, 0, 8, 100, 67, 0, 8, 115, 67, 0, 9, 130, 66, 0, 36, 230, 50, 100, 60, 40), listOf(Touch(PRIMITIVE_LOW_TICK, 0.6f), Touch(PRIMITIVE_TICK, 0.35f, 340), Touch(PRIMITIVE_TICK, 0.42f, 70), Touch(PRIMITIVE_TICK, 0.5f, 70), Touch(PRIMITIVE_TICK, 0.58f, 70), Touch(PRIMITIVE_TICK, 0.66f, 70), Touch(PRIMITIVE_CLICK, 1f, 68), Touch(PRIMITIVE_THUD, 0.5f, 15))),
            "fly" to Feel(0, intArrayOf(7, 70), listOf(Touch(PRIMITIVE_TICK, 0.35f))),
            // bubbles: caught, and burst. The hole: a swallow, and the hiccup with the plop
            "bubble" to Feel(0, intArrayOf(7, 45), listOf(Touch(PRIMITIVE_LOW_TICK, 0.3f))),
            "soap" to Feel(0, intArrayOf(8, 100), listOf(Touch(PRIMITIVE_TICK, 0.6f))),
            "gulp" to Feel(1, intArrayOf(12, 60, 43, 0, 22, 130, 20, 50), listOf(Touch(PRIMITIVE_LOW_TICK, 0.4f), Touch(PRIMITIVE_THUD, 0.4f, 45))),
            "holeOut" to Feel(2, intArrayOf(14, 130, 76, 0, 9, 100, 101, 0, 24, 110, 30, 50), listOf(Touch(PRIMITIVE_CLICK, 0.5f), Touch(PRIMITIVE_TICK, 0.6f, 78), Touch(PRIMITIVE_THUD, 0.45f, 100))),
            // the hot streak breaks loose: one blow, two sparks. It lands softly. Your best is near: two heartbeats
            "dbl" to Feel(4, intArrayOf(36, 240, 30, 90, 20, 0, 9, 120, 53, 0, 10, 150), listOf(Touch(PRIMITIVE_CLICK, 1f), Touch(PRIMITIVE_THUD, 0.6f, 10), Touch(PRIMITIVE_TICK, 0.6f, 40), Touch(PRIMITIVE_TICK, 0.8f, 55))),
            "dblEnd" to Feel(2, intArrayOf(20, 90, 90, 0, 16, 50), listOf(Touch(PRIMITIVE_LOW_TICK, 0.7f), Touch(PRIMITIVE_LOW_TICK, 0.4f, 90))),
            "closing" to Feel(2, intArrayOf(22, 120, 178, 0, 24, 90), listOf(Touch(PRIMITIVE_THUD, 0.45f), Touch(PRIMITIVE_THUD, 0.35f, 178))),
            // a hair away: the tick of near, and the heart behind it
            "nearer" to Feel(1, intArrayOf(10, 140, 40, 0, 20, 110), listOf(Touch(PRIMITIVE_TICK, 0.9f), Touch(PRIMITIVE_LOW_TICK, 0.7f, 42))),
            // the menus: a character jumps away, lands, answers a finger
            "hopOut" to Feel(0, intArrayOf(9, 70), listOf(Touch(PRIMITIVE_TICK, 0.4f))),
            "hopIn" to Feel(1, intArrayOf(15, 130, 60, 0, 7, 50), listOf(Touch(PRIMITIVE_CLICK, 0.45f), Touch(PRIMITIVE_TICK, 0.25f, 62))),
            "poke" to Feel(0, intArrayOf(9, 100), listOf(Touch(PRIMITIVE_TICK, 0.55f))),
            // a gem: three steps up. Big: a dull knock for each one you hit, and the heavy landing. pulse: they are close, and you feel your heart
            "gem" to Feel(3, intArrayOf(12, 120, 58, 0, 14, 160, 56, 0, 28, 230, 40, 70), listOf(Touch(PRIMITIVE_CLICK, 0.4f), Touch(PRIMITIVE_CLICK, 0.6f, 62), Touch(PRIMITIVE_CLICK, 0.95f, 62))),
            "bump" to Feel(2, intArrayOf(26, 230, 16, 90), listOf(Touch(PRIMITIVE_CLICK, 1f))),
            "stomp" to Feel(4, intArrayOf(46, 255, 40, 130, 50, 60), listOf(Touch(PRIMITIVE_CLICK, 1f), Touch(PRIMITIVE_THUD, 1f))),
            "pulse" to Feel(1, intArrayOf(18, 110, 92, 0, 14, 70), listOf(Touch(PRIMITIVE_CLICK, 0.45f), Touch(PRIMITIVE_CLICK, 0.25f, 92))),
            "treasure" to Feel(4, intArrayOf(8, 130, 52, 0, 8, 100, 52, 0, 8, 75, 112, 0, 8, 75, 92, 0, 9, 100, 111, 0, 10, 130, 150, 0, 20, 170, 50, 70, 60, 30), listOf(Touch(PRIMITIVE_TICK, 0.6f), Touch(PRIMITIVE_TICK, 0.45f, 55), Touch(PRIMITIVE_TICK, 0.35f, 55), Touch(PRIMITIVE_TICK, 0.35f, 115), Touch(PRIMITIVE_TICK, 0.45f, 95), Touch(PRIMITIVE_TICK, 0.6f, 115), Touch(PRIMITIVE_CLICK, 0.65f, 155), Touch(PRIMITIVE_LOW_TICK, 0.5f, 20))),
            "set" to Feel(4, intArrayOf(9, 80, 120, 0, 9, 90, 120, 0, 10, 100, 120, 0, 10, 115, 120, 0, 11, 130, 120, 0, 11, 145, 248, 0, 34, 230, 40, 100, 60, 40), listOf(Touch(PRIMITIVE_TICK, 0.4f), Touch(PRIMITIVE_TICK, 0.45f, 122), Touch(PRIMITIVE_TICK, 0.5f, 122), Touch(PRIMITIVE_TICK, 0.6f, 122), Touch(PRIMITIVE_TICK, 0.7f, 122), Touch(PRIMITIVE_TICK, 0.8f, 122), Touch(PRIMITIVE_CLICK, 1f, 250), Touch(PRIMITIVE_THUD, 0.5f, 15))),
            "heart" to Feel(3, intArrayOf(24, 170, 176, 0, 30, 120, 30, 50), listOf(Touch(PRIMITIVE_THUD, 0.7f), Touch(PRIMITIVE_THUD, 0.5f, 176))),
            "goOn" to Feel(4, intArrayOf(60, 15, 120, 25, 120, 35, 180, 0, 30, 130, 390, 0, 36, 180, 264, 0, 24, 235, 30, 80), listOf(Touch(PRIMITIVE_SLOW_RISE, 0.3f), Touch(PRIMITIVE_THUD, 0.5f, 330), Touch(PRIMITIVE_THUD, 0.75f, 390), Touch(PRIMITIVE_CLICK, 1f, 264))),
            // the king: three heavy steps and a voice, what a hit does to him, and how he bursts
            "king" to Feel(4, intArrayOf(34, 130, 326, 0, 36, 175, 324, 0, 44, 230, 60, 120, 90, 150, 90, 110, 90, 70, 90, 35), listOf(Touch(PRIMITIVE_THUD, 0.5f), Touch(PRIMITIVE_THUD, 0.75f, 326), Touch(PRIMITIVE_THUD, 1f, 324), Touch(PRIMITIVE_SLOW_RISE, 0.6f, 40), Touch(PRIMITIVE_QUICK_FALL, 0.6f))),
            "kingHit" to Feel(3, intArrayOf(28, 240, 20, 0, 30, 130, 30, 60), listOf(Touch(PRIMITIVE_CLICK, 1f), Touch(PRIMITIVE_THUD, 0.7f, 15))),
            "kingDown" to Feel(4, intArrayOf(40, 255, 50, 170, 60, 110, 60, 60, 210, 0, 7, 90, 58, 0, 7, 90, 58, 0, 7, 90, 58, 0, 7, 90, 58, 0, 7, 90, 113, 0, 30, 215, 50, 80, 50, 30), listOf(Touch(PRIMITIVE_CLICK, 1f), Touch(PRIMITIVE_THUD, 1f), Touch(PRIMITIVE_QUICK_FALL, 0.7f), Touch(PRIMITIVE_TICK, 0.5f, 190), Touch(PRIMITIVE_TICK, 0.5f, 58), Touch(PRIMITIVE_TICK, 0.5f, 58), Touch(PRIMITIVE_TICK, 0.5f, 58), Touch(PRIMITIVE_TICK, 0.5f, 58), Touch(PRIMITIVE_CLICK, 0.9f, 113), Touch(PRIMITIVE_THUD, 0.45f, 15))),
            "saved" to Feel(4, intArrayOf(32, 255, 36, 0, 40, 130, 40, 60), listOf(Touch(PRIMITIVE_CLICK, 1f), Touch(PRIMITIVE_THUD, 0.8f, 30))),
            // you crash: a hard thump, a tiny gap, a deep rumble that dies away. Always the pattern, because only it can fade like this
            "hit" to Feel(5, intArrayOf(38, 255, 34, 0, 60, 190, 60, 135, 70, 90, 80, 52, 90, 26), null),
        )

        /** Words of older versions. */
        val OLD: Map<String, String> = mapOf("shell" to "shield", "burst" to "fire", "melt" to "water", "tie" to "gilt", "gold" to "gilt", "tongue" to "lock", "ghost" to "tick")
    }
}
