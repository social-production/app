package org.socialproduction.app.push

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONObject
import org.socialproduction.app.MainActivity
import org.socialproduction.app.R

/**
 * Shows an opened notice (ADR 0150). Tapping it opens the app on the notice's link. A call rings
 * instead ([Calls], ADR 0181), and a private chat's message is judged first ([Chats], ADR 0199).
 * Nothing is shown from someone you blocked, or in a category switched off in Settings.
 */
object Notifier {
    const val NOTICES = "notices"
    private const val MESSAGES = "messages"
    private val CALLS = setOf("call", "missed-call", "call-over")

    fun wake(ctx: Context, from: String, id: String, call: Boolean, nonce: String, data: String) {
        if (!PushState.firstTime(ctx, id)) return
        val opened = DeviceKey.open(ctx, from, nonce, data)
        if (opened == null) {
            // A call that can't be opened can't be told from a stranger's, so it doesn't ring.
            if (!call) show(ctx, id, JSONObject())
            return
        }
        val device = Keys.b64(from)
        val person = Sender.person(device, opened.optJSONObject("pass")) ?: return
        if (Callers.blocked(ctx, device, person)) return
        val notice = opened.optJSONObject("notice") ?: JSONObject()
        val kind = notice.optString("kind")
        when {
            kind in CALLS -> Calls.heard(ctx, kind, notice.optString("link"), person)
            Chats.isChat(notice) -> Chats.heard(ctx, notice, person)
            Chats.off(ctx, notice.optString("category")) -> return
            Chats.details(ctx) -> show(ctx, id, notice)
            else -> show(ctx, id, JSONObject().put("link", notice.optString("link")))
        }
    }

    /** A private chat's message: one notification for each chat, with its newest words. */
    fun message(ctx: Context, shown: Chats.Shown, loud: Boolean) {
        channel(ctx)
        val manager = NotificationManagerCompat.from(ctx)
        // Changing one that is up without a sound; a new one that must be silent says so itself.
        val up = runCatching { manager.activeNotifications.any { it.tag == shown.tag } }.getOrDefault(false)
        val notification = NotificationCompat.Builder(ctx, MESSAGES)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setContentTitle(shown.title)
            .setContentText(shown.body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(shown.body))
            .setContentIntent(open(ctx, shown.tag, shown.link))
            .setAutoCancel(true)
            .setOnlyAlertOnce(!loud)
            .setSilent(!loud && !up)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .build()
        if (manager.areNotificationsEnabled()) {
            runCatching { manager.notify(shown.tag, 0, notification) }
        }
    }

    fun cancel(ctx: Context, tag: String) = NotificationManagerCompat.from(ctx).cancel(tag, 0)

    private fun show(ctx: Context, id: String, notice: JSONObject) {
        channel(ctx)
        val notification = NotificationCompat.Builder(ctx, NOTICES)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setContentTitle(notice.optString("title").ifEmpty { "Social Production" })
            .setContentText(notice.optString("body").ifEmpty { ctx.getString(R.string.push_new) })
            .setContentIntent(open(ctx, id, notice.optString("link").ifEmpty { "/notifications" }))
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_SOCIAL)
            .build()
        val manager = NotificationManagerCompat.from(ctx)
        if (manager.areNotificationsEnabled()) runCatching { manager.notify(id, 0, notification) }
    }

    /** Opens the app on `link`; `id` keeps one notification's intent apart from the next. */
    fun open(ctx: Context, id: String, link: String): PendingIntent =
        PendingIntent.getActivity(
            ctx,
            id.hashCode(),
            Intent(ctx, MainActivity::class.java)
                .putExtra(MainActivity.LINK, link)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

    fun channel(ctx: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val manager = ctx.getSystemService(NotificationManager::class.java) ?: return
        for ((id, name) in listOf(NOTICES to R.string.channel_notices, MESSAGES to R.string.channel_messages)) {
            manager.createNotificationChannel(
                NotificationChannel(id, ctx.getString(name), NotificationManager.IMPORTANCE_HIGH),
            )
        }
    }
}
