package org.socialproduction.app.push

import android.content.Context

/**
 * What this phone keeps about push (ADR 0150): which service wakes it ("fcm" for Google's, or
 * "unifiedpush"), the token or endpoint that service gave, and a link a tapped notification
 * should open. The web app reads these through [PushBridge] and registers the token with the
 * person's relays over the network.
 */
object PushState {
    private const val PREFS = "sp-push"

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun mode(ctx: Context): String = prefs(ctx).getString("mode", "fcm") ?: "fcm"

    fun setMode(ctx: Context, mode: String) = prefs(ctx).edit().putString("mode", mode).apply()

    /** "android" (Google's push) or "unifiedpush", and the token for it. */
    fun token(ctx: Context): Pair<String, String>? {
        val p = prefs(ctx)
        val platform = p.getString("platform", null) ?: return null
        val token = p.getString("token", null) ?: return null
        return platform to token
    }

    fun setToken(ctx: Context, platform: String, token: String?) {
        val edit = prefs(ctx).edit()
        if (token == null) edit.remove("platform").remove("token")
        else edit.putString("platform", platform).putString("token", token)
        edit.apply()
    }

    fun setLink(ctx: Context, link: String?) = prefs(ctx).edit().putString("link", link).apply()

    /** The link a tapped notification asked for, once. */
    fun takeLink(ctx: Context): String? {
        val link = prefs(ctx).getString("link", null)
        if (link != null) setLink(ctx, null)
        return link
    }

    /** True the first time a notice id is seen: the same notice can come from several relays. */
    fun firstTime(ctx: Context, id: String): Boolean {
        val p = prefs(ctx)
        val seen = (p.getString("seen", "") ?: "").split(' ').filter { it.isNotEmpty() }
        if (id in seen) return false
        p.edit().putString("seen", (seen.takeLast(49) + id).joinToString(" ")).apply()
        return true
    }
}
