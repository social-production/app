package org.socialproduction.app.help

import android.content.Context
import android.webkit.JavascriptInterface
import org.json.JSONObject

/** What the Network page sees of helping on Android, as `window.SpHelp` (ADR 0183). */
class HelpBridge(context: Context) {
    private val ctx = context.applicationContext

    init {
        HelpEngine.makeRoom(ctx)
    }

    @JavascriptInterface
    fun state(): String = JSONObject()
        .put("on", HelpState.on(ctx))
        .put("limitGb", HelpState.limitGb(ctx))
        .put("mayHelp", HelpState.mayHelp(ctx))
        .put("freeBytes", HelpState.free(ctx))
        .toString()

    @JavascriptInterface
    fun choose(on: Boolean, limitGb: Int) {
        if (limitGb !in LIMITS) return
        val before = HelpState.on(ctx) to HelpState.limitGb(ctx)
        HelpState.choose(ctx, on, limitGb)
        if (before == on to limitGb) return
        if (!on) HelpJob.cancel(ctx) else if (!HelpWork.busy()) HelpJob.schedule(ctx)
        HelpWork.look()
    }

    companion object {
        private val LIMITS = listOf(2, 5, 10, 20)
    }
}
