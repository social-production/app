package org.socialproduction.app.help

import android.app.ActivityManager
import android.app.job.JobParameters
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.os.Process
import android.os.SystemClock
import android.util.Log
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/**
 * The helping itself (ADR 0183): one thread, for as long as Android gives this process a job. A job
 * may be ended after 10 minutes, so after 9 the other one is asked for. When that starts, the first
 * one finishes, and others never notice. The other is asked for with a delay from the start too: it
 * carries on when this process is gone by then. Android can be minutes late with a delay.
 */
object HelpWork {
    private const val TAG = "SpHelp"
    private const val LOOK_EVERY_MS = 5_000L
    private const val HAND_OVER_MS = 9 * 60_000L
    private const val SAFETY_MS = 10 * 60_000L
    private const val LATER_MS = 60 * 60_000L
    private const val SOON_MS = 5_000L

    private val jobs = LinkedHashMap<Int, Pair<HelpJob, JobParameters>>()
    private var startedAt = 0L
    private var asked = false
    private var worker: Thread? = null
    private var wake = CountDownLatch(1)

    /** Whether the app's window was opened in this process, which then lives and dies with it. */
    @Volatile var window = false

    @Synchronized
    fun join(job: HelpJob, params: JobParameters) {
        val before = jobs.toMap()
        jobs.clear()
        jobs[params.jobId] = job to params
        before.filterKeys { it != params.jobId }.values.forEach { (old, p) -> old.jobFinished(p, false) }
        startedAt = SystemClock.elapsedRealtime()
        asked = false
        HelpJob.schedule(job, HelpJob.other(params.jobId), SAFETY_MS)
        if (worker == null) start(job.applicationContext)
        Log.i(TAG, "job ${params.jobId} started")
    }

    /** Android ends the job: stop now, and ask to go on when the phone charges again. */
    @Synchronized
    fun leave(ctx: Context, id: Int) {
        jobs.remove(id) ?: return
        Log.i(TAG, "Android ended job $id")
        if (jobs.isNotEmpty()) return
        wake.countDown()
        if (HelpState.on(ctx)) HelpJob.again(ctx, SOON_MS)
    }

    /**
     * The app's window closes, and this process with it. Android starts a job that was cut off again
     * much later, so ask for the other one now.
     */
    @Synchronized
    fun closing(ctx: Context) {
        val id = jobs.keys.firstOrNull() ?: return
        if (HelpState.on(ctx)) HelpJob.schedule(ctx, HelpJob.other(id), SOON_MS)
    }

    /** The person turned it off or on, or chose another limit: look now. */
    @Synchronized
    fun look() = wake.countDown()

    /** Whether a job runs, or the node is still coming to rest after one. */
    @Synchronized
    fun busy(): Boolean = worker != null

    private fun start(ctx: Context) {
        wake = CountDownLatch(1)
        worker = Thread({ work(ctx) }, "sp-help").also { it.start() }
    }

    private fun work(ctx: Context) {
        var said = ""
        var word = "starting"
        while (goesOn(ctx) && (word.startsWith("helping") || word == "starting")) {
            word = runCatching { HelpEngine.help(ctx) }.getOrElse { "failed" }
            if (word != said) Log.i(TAG, word)
            said = word
            pause()
        }
        Log.i(TAG, "stopping")
        runCatching { HelpEngine.stop(ctx) }
        Log.i(TAG, "stopped")
        done(ctx, word)
    }

    @Synchronized
    private fun goesOn(ctx: Context): Boolean {
        val id = jobs.keys.firstOrNull() ?: return false
        if (!HelpState.on(ctx) || !HelpState.mayHelp(ctx)) return false
        if (!asked && SystemClock.elapsedRealtime() - startedAt > HAND_OVER_MS) {
            asked = true
            HelpJob.schedule(ctx, HelpJob.other(id))
        }
        return true
    }

    private fun pause() {
        val until = synchronized(this) { wake }
        until.await(LOOK_EVERY_MS, TimeUnit.MILLISECONDS)
        synchronized(this) { if (jobs.isNotEmpty() && wake.count == 0L) wake = CountDownLatch(1) }
    }

    /** The node is at rest. Nothing to do here for a while, or a job that came in meanwhile. */
    @Synchronized
    private fun done(ctx: Context, word: String) {
        worker = null
        val left = jobs.values.toList()
        jobs.clear()
        left.forEach { (job, params) -> job.jobFinished(params, false) }
        if (word == "nothing") {
            // No account here any more: the next person chooses for themselves.
            HelpState.choose(ctx, false, HelpState.limitGb(ctx))
            HelpJob.cancel(ctx)
        } else if (left.isNotEmpty() && HelpState.on(ctx)) {
            val later = word in listOf("full", "low", "failed") || HelpState.onlyElsewhere(ctx)
            HelpJob.again(ctx, if (later) LATER_MS else SOON_MS)
        }
        if (!window) Handler(Looper.getMainLooper()).postDelayed({ quit(ctx) }, SOON_MS)
    }

    /**
     * Holochain doesn't take down everything when it closes, so the process goes too, once nothing
     * else needs it. Never while a notice or a call is being shown.
     */
    @Synchronized
    private fun quit(ctx: Context) {
        if (window || worker != null) return
        val me = ActivityManager.RunningAppProcessInfo()
        ActivityManager.getMyMemoryState(me)
        if (me.importance >= ActivityManager.RunningAppProcessInfo.IMPORTANCE_CACHED) {
            Log.i(TAG, "closing")
            Process.killProcess(Process.myPid())
        } else {
            Handler(Looper.getMainLooper()).postDelayed({ quit(ctx) }, LOOK_EVERY_MS)
        }
    }
}
