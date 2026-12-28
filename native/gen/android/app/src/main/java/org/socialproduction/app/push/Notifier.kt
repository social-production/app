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
 * Shows an opened notice (ADR 0150): who and what, never a message's text. Tapping it opens the
 * app on the notice's link. A call rings instead ([Calls], ADR 0181). Nothing is shown from
 * someone you blocked, whatever the notice is.
 */
object Notifier {
    const val NOTICES = "notices"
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
        if (kind in CALLS) Calls.heard(ctx, kind, notice.optString("link"), person)
        else show(ctx, id, notice)
    }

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
        manager.createNotificationChannel(
            NotificationChannel(NOTICES, ctx.getString(R.string.channel_notices), NotificationManager.IMPORTANCE_HIGH),
        )
    }
}
