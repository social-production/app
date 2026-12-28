package org.socialproduction.app.push

import android.content.Context
import android.net.Uri
import org.json.JSONArray
import org.json.JSONObject
import org.socialproduction.app.MainActivity
import org.socialproduction.app.R

/**
 * A private chat's message while the app is closed (ADR 0199). The web app writes down this
 * person's chats and what Settings says whenever they change (`ui/src/lib/services/chatList.ts`),
 * and a message is judged by that, as `domain/chatNotices.ts` does: nothing from a muted chat, the
 * names this person knows, and the sender's words only when they are in that chat.
 */
object Chats {
    /** What to show; `tag` keeps it to one notification for each chat. */
    class Shown(val tag: String, val title: String, val body: String, val link: String)

    /** A chat that made a sound stays silent for this long, however much is written in it. */
    private const val QUIET_MS = 60_000L
    private const val PREFS = "sp-chats"
    private const val APP = "Social Production"
    private const val NEW = "new"
    private val CHAT = Regex("[\\w-]+\\.(direct|group)\\.[\\w-]+")

    /** The chats on screen; the page says so, and takes it back when it is hidden. */
    @Volatile private var open: List<String> = emptyList()

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    private fun read(ctx: Context, name: String): JSONObject =
        runCatching { JSONObject(prefs(ctx).getString(name, null) ?: "{}") }.getOrDefault(JSONObject())

    private fun save(ctx: Context, name: String, json: String) {
        if (runCatching { JSONObject(json) }.isSuccess) prefs(ctx).edit().putString(name, json).apply()
    }

    fun saveList(ctx: Context, list: String) = save(ctx, "list", list)

    fun saveChoices(ctx: Context, choices: String) = save(ctx, "choices", choices)

    /** These chats are on screen now, so their notifications go, and so does the one for chats this
     *  phone didn't know: it knows them now. */
    fun onScreen(ctx: Context, chats: String) {
        open = runCatching { JSONArray(chats).strings() }.getOrDefault(emptyList())
        for (chat in if (open.isEmpty()) open else open + NEW) {
            Notifier.cancel(ctx, tag(chat))
            prefs(ctx).edit().remove(tag(chat)).apply()
        }
    }

    /** Whatever its kind says, a notice that opens a private chat is judged as that chat's. */
    fun isChat(notice: JSONObject): Boolean =
        notice.optString("kind") == "message" || notice.optString("link").startsWith("/messages?")

    /** Settings › Notifications on this phone: whether a category is off, and "Show what it's about". */
    fun off(ctx: Context, category: String): Boolean =
        category in (read(ctx, "choices").optJSONArray("off")?.strings() ?: emptyList())

    fun details(ctx: Context): Boolean = read(ctx, "choices").optBoolean("details", true)

    /** A message from `person`, whose device sealed it: shown, updated, or dropped. */
    @Synchronized
    fun heard(ctx: Context, notice: JSONObject, person: ByteArray) {
        val mention = notice.optString("kind") == "mention"
        if (off(ctx, "messages") && !(mention && !off(ctx, "comments"))) return
        val chat = named(notice.optString("link"))
        if (chat != null && MainActivity.visible && chat in open) return
        val shown = judge(ctx, chat, notice.optString("body"), person) ?: return
        val now = System.currentTimeMillis()
        val loud = now - prefs(ctx).getLong(shown.tag, 0L) !in 0 until QUIET_MS
        if (loud) prefs(ctx).edit().putLong(shown.tag, now).apply()
        Notifier.message(ctx, shown, loud)
    }

    private fun judge(ctx: Context, chat: String?, body: String, person: ByteArray): Shown? {
        val list = read(ctx, "list")
        val words = list.optJSONObject("words") ?: JSONObject()
        val generic = words.optString("message").ifEmpty { ctx.getString(R.string.push_new) }
        val known = list.optJSONArray("chats")?.objects()?.firstOrNull { it.optString("chat") == chat }
        if (known?.optBoolean("quiet") == true) return null
        val sender = known?.optJSONArray("people")?.strings()?.firstOrNull { Keys.same(it, person) }
        val group = known?.optBoolean("group") == true
        // A direct chat has two people. A group may have grown, and a chat may be new, since the app
        // was last open: that says there is a message, never what a stranger wrote.
        if (known != null && !group && sender == null) return null
        val tag = tag(if (known != null && chat != null) chat else NEW)
        val link = if (chat == null) "/messages" else "/messages?conversation=${Uri.encode(chat)}"
        if (!details(ctx)) {
            val hidden = words.optString("hidden").ifEmpty { ctx.getString(R.string.push_new) }
            return Shown(tag, APP, hidden, link)
        }
        val title = known?.optString("title") ?: ""
        if (sender == null) return Shown(tag, title.ifEmpty { APP }, generic, link)
        val name = list.optJSONObject("names")?.optString(sender)?.ifEmpty { null } ?: APP
        val said = if (body == "Photo") words.optString("photo") else body
        return Shown(tag, if (group) "$name · $title" else name, said.ifEmpty { generic }, link)
    }

    private fun tag(chat: String) = "chat:$chat"

    private fun named(link: String): String? =
        runCatching { Uri.parse(link).getQueryParameter("conversation") }.getOrNull()
            ?.takeIf { CHAT.matches(it) }

    private fun JSONArray.strings() = (0 until length()).map { optString(it) }

    private fun JSONArray.objects() = (0 until length()).mapNotNull { optJSONObject(it) }
}
