package org.socialproduction.app.help

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import android.os.Build

/**
 * Android starts this when the phone charges, is on a connection that isn't counted and has space
 * left, also after a restart, and stops it when any of that ends (ADR 0183). A job needs no
 * notification and no declaration for Google Play.
 */
class HelpJob : JobService() {
    override fun onStartJob(params: JobParameters): Boolean {
        if (!HelpState.on(this)) return false
        HelpWork.join(this, params)
        return true
    }

    /**
     * Never `true`: Android would wait longer each time before it tries again, up to 5 hours, and
     * being unplugged isn't a failure. A new job starts without that history.
     */
    override fun onStopJob(params: JobParameters): Boolean {
        HelpWork.leave(applicationContext, params.jobId)
        return false
    }

    companion object {
        /** Two, so the next one can take over before Android ends the one that runs. */
        private val IDS = intArrayOf(1830, 1831)

        fun other(id: Int): Int = IDS.first { it != id }

        /** Ask Android to start helping when it can, but not within `wait` ms. */
        fun schedule(ctx: Context, id: Int = IDS[0], wait: Long = 0) {
            val job = JobInfo.Builder(id, ComponentName(ctx, HelpJob::class.java))
                .setRequiresCharging(true)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_UNMETERED)
                .setPersisted(true)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) job.setRequiresStorageNotLow(true)
            if (wait > 0) job.setMinimumLatency(wait)
            ctx.getSystemService(JobScheduler::class.java)?.schedule(job.build())
        }

        /** Helping stopped, and none of the two runs: one new job, not within `wait` ms. */
        fun again(ctx: Context, wait: Long) {
            cancel(ctx)
            schedule(ctx, wait = wait)
        }

        fun cancel(ctx: Context) {
            val jobs = ctx.getSystemService(JobScheduler::class.java) ?: return
            IDS.forEach { jobs.cancel(it) }
        }

        /** As the app opens: Android forgets jobs when someone force-stops an app. */
        fun ensure(ctx: Context) {
            if (!HelpState.on(ctx) || HelpWork.busy()) return
            val jobs = ctx.getSystemService(JobScheduler::class.java) ?: return
            if (jobs.allPendingJobs.none { it.id in IDS }) schedule(ctx)
        }
    }
}
