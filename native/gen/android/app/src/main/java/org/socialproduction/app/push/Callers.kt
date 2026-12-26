package org.socialproduction.app.push

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/**
 * Who may ring this phone while the app is closed (ADR 0181): the other person of each of your
 * direct chats, without those you blocked. The web app writes the list whenever it changes
 * (`ui/src/lib/services/callers.ts`); until it has, nobody rings.
 */
object Callers {
    class Caller(val chat: String, val name: String)

    private const val PREFS = "sp-callers"

    private fun list(ctx: Context): JSONObject {
        val text = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("list", null)
        return runCatching { JSONObject(text ?: "{}") }.getOrDefault(JSONObject())
    }

    fun save(ctx: Context, list: String) {
        if (runCatching { JSONObject(list) }.isFailure) return
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("list", list).apply()
    }

    /** The caller, if `person` is the other one in the direct chat `chat`. The name is the one the
     *  app knows them by, never what the notice says. */
    fun find(ctx: Context, chat: String, person: ByteArray): Caller? {
        val callers = list(ctx).optJSONArray("callers") ?: return null
        return callers.objects()
            .firstOrNull { it.optString("chat") == chat && same(it.optString("person"), person) }
            ?.let { Caller(chat, it.optString("name")) }
    }

    /** Whether you blocked this person, or this device of theirs. */
    fun blocked(ctx: Context, from: ByteArray, person: ByteArray): Boolean {
        val blocked = list(ctx).optJSONArray("blocked") ?: return false
        return (0 until blocked.length()).any {
            val key = blocked.optString(it)
            same(key, person) || same(key, from)
        }
    }

    private fun same(agent: String, key: ByteArray): Boolean =
        runCatching { Keys.core(Keys.agent(agent)).contentEquals(Keys.core(key)) }.getOrDefault(false)

    private fun JSONArray.objects() = (0 until length()).mapNotNull { optJSONObject(it) }
}
