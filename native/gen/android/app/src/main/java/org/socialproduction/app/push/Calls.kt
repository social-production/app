package org.socialproduction.app.push

import android.content.Context
import android.net.Uri
import androidx.core.app.NotificationManagerCompat
import org.json.JSONObject
import org.socialproduction.app.MainActivity

/**
 * A call that reached this phone through a push (ADR 0181): what state it is in, for the
 * notification and for the page. The page can be closed, just opening, or open; it reads the call
 * from here (`ui/src/lib/holo/phoneCalls.ts`) and hears `sp-call` when it changes.
 */
object Calls {
    /** The ring. The caller waits 60 s (`callTiming.ts` WAKE_MS), which leaves someone who picks
     *  up at the last moment enough time for the app to start and answer. */
    const val RING_MS = 45_000L

    /** After this a call left in `state` says nothing any more: every caller has given up. */
    private const val STALE_MS = 90_000L
    private const val PREFS = "sp-calls"
    private val WAITING = listOf("ringing", "shown", "answer")

    /** The call being talked in. Not kept: if Android stops the app, the call has gone with it. */
    @Volatile private var live: String? = null

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    /** The latest call: `id`, `chat`, `name`, `state`, `at`. Null once it is old. */
    private fun latest(ctx: Context): JSONObject? {
        val call = runCatching { JSONObject(prefs(ctx).getString("call", "") ?: "") }.getOrNull()
        val age = System.currentTimeMillis() - (call?.optLong("at") ?: 0L)
        return call?.takeIf { age in 0..STALE_MS }
    }

    private fun save(ctx: Context, call: JSONObject) {
        prefs(ctx).edit().putString("call", call.toString()).commit()
    }

    private fun setState(ctx: Context, id: String, state: String) {
        val call = latest(ctx)?.takeIf { it.optString("id") == id } ?: return
        save(ctx, call.put("state", state))
        MainActivity.tell("sp-call")
    }

    private fun stateOf(ctx: Context, id: String): String? =
        latest(ctx)?.takeIf { it.optString("id") == id }?.optString("state")

    private fun ended(ctx: Context): List<String> =
        (prefs(ctx).getString("ended", "") ?: "").split(' ').filter { it.isNotEmpty() }

    /** The end of a call can arrive before the call does. */
    private fun end(ctx: Context, id: String) {
        if (id !in ended(ctx)) {
            prefs(ctx).edit().putString("ended", (ended(ctx).takeLast(29) + id).joinToString(" ")).commit()
        }
        NotificationManagerCompat.from(ctx).cancel(CallNotification.tag(id), 0)
    }

    /** What the page asks: the call to show, as JSON. */
    fun json(ctx: Context): String? = latest(ctx)?.toString()

    /** A notice about a call, from someone who may ring this phone. */
    @Synchronized
    fun heard(ctx: Context, kind: String, link: String, person: ByteArray) {
        val query = Uri.parse(link)
        val chat = query.getQueryParameter("conversation") ?: return
        val id = query.getQueryParameter("call") ?: return
        val caller = Callers.find(ctx, chat, person) ?: return
        when (kind) {
            "call" -> ring(ctx, id, caller)
            "missed-call" -> missed(ctx, id, caller)
            "call-over" -> over(ctx, id)
        }
    }

    private fun ring(ctx: Context, id: String, caller: Callers.Caller) {
        val now = latest(ctx)
        if (id in ended(ctx) || now?.optString("id") == id) return
        // One call at a time; whoever else calls meanwhile leaves a missed call.
        if (live != null || now?.optString("state") in WAITING) return
        val open = MainActivity.visible
        save(
            ctx,
            JSONObject()
                .put("id", id)
                .put("chat", caller.chat)
                .put("name", caller.name)
                .put("face", caller.face)
                .put("state", if (open) "shown" else "ringing")
                .put("at", System.currentTimeMillis()),
        )
        // In front, the page's own call screen rings.
        if (open) {
            MainActivity.tell("sp-call")
            return
        }
        MainActivity.ringOverLock { waiting(ctx, id) }
        CallNotification.ring(ctx, id, caller.name, caller.face)
    }

    private fun missed(ctx: Context, id: String, caller: Callers.Caller) {
        val state = stateOf(ctx, id)
        over(ctx, id)
        if (live != id && state != "declined") {
            CallNotification.missed(ctx, id, caller)
        }
    }

    private fun over(ctx: Context, id: String) {
        val state = stateOf(ctx, id)
        end(ctx, id)
        if (state == "ringing" || state == "shown") {
            setState(ctx, id, "over")
            MainActivity.quietOverLock()
        }
    }

    /** Answer on the notification: the app opens and takes the call. */
    @Synchronized
    fun answer(ctx: Context, id: String) {
        if (stateOf(ctx, id) != "ringing") return
        NotificationManagerCompat.from(ctx).cancel(CallNotification.tag(id), 0)
        setState(ctx, id, "answer")
    }

    /** Decline on the notification. An app still running tells the caller; a closed one can't, and
     *  isn't opened for it: the caller hears it ring out. */
    @Synchronized
    fun decline(ctx: Context, id: String) {
        end(ctx, id)
        setState(ctx, id, "declined")
        MainActivity.quietOverLock()
    }

    /** Nobody picked up in time, or the notification was swiped away. */
    @Synchronized
    fun expired(ctx: Context, id: String) {
        if (stateOf(ctx, id) != "ringing") return
        val call = latest(ctx) ?: return
        end(ctx, id)
        setState(ctx, id, "over")
        MainActivity.quietOverLock()
        val caller = Callers.Caller(call.optString("chat"), call.optString("name"), call.optString("face"))
        CallNotification.missed(ctx, id, caller)
    }

    /** The page answered (`live`), declined, or heard that the call ended: stop ringing. */
    @Synchronized
    fun ringOver(ctx: Context, id: String, live: Boolean) {
        end(ctx, id)
        if (live) this.live = id
        val call = latest(ctx)?.takeIf { it.optString("id") == id } ?: return
        // A button's `declined` stays, so a missed call isn't left for it.
        if (call.optString("state") != "declined") save(ctx, call.put("state", "over"))
    }

    /** The call screen closed. */
    fun gone() {
        live = null
    }

    /** Whether `id` is still a call to show over a locked screen. */
    fun waiting(ctx: Context, id: String): Boolean = stateOf(ctx, id) in WAITING
}
