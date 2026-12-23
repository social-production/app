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
 * Shows an opened notice (ADR 0150): who and what, never a message's text. A call rings with a
 * full-screen notification (the phone's call screen while locked) for 30 seconds; tapping any
 * notification opens the app on the notice's link.
 */
object Notifier {
    private const val NOTICES = "notices"
    private const val CALLS = "calls"
    private const val RING_MS = 30_000L

    fun wake(ctx: Context, from: String, id: String, call: Boolean, nonce: String, data: String) {
        if (!PushState.firstTime(ctx, id)) return
        val opened = DeviceKey.open(ctx, from, nonce, data)
        val notice = opened?.optJSONObject("notice") ?: JSONObject()
        show(ctx, id, notice, call)
    }

    private fun show(ctx: Context, id: String, notice: JSONObject, call: Boolean) {
        channels(ctx)
        val title = notice.optString("title").ifEmpty { "Social Production" }
        val body = notice.optString("body").ifEmpty {
            ctx.getString(if (call) R.string.push_call else R.string.push_new)
        }
        val link = notice.optString("link").ifEmpty { "/notifications" }
        val open = PendingIntent.getActivity(
            ctx,
            id.hashCode(),
            Intent(ctx, MainActivity::class.java)
                .putExtra(MainActivity.LINK, link)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val builder = NotificationCompat.Builder(ctx, if (call) CALLS else NOTICES)
            .setSmallIcon(R.drawable.ic_notify)
            .setContentTitle(title)
            .setContentText(body)
            .setContentIntent(open)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
        if (call) {
            builder.setCategory(NotificationCompat.CATEGORY_CALL)
                .setFullScreenIntent(open, true)
                .setOngoing(true)
                .setTimeoutAfter(RING_MS)
        } else {
            builder.setCategory(NotificationCompat.CATEGORY_SOCIAL)
        }
        val manager = NotificationManagerCompat.from(ctx)
        if (manager.areNotificationsEnabled()) {
            runCatching { manager.notify(id, 0, builder.build()) }
        }
    }

    private fun channels(ctx: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val manager = ctx.getSystemService(NotificationManager::class.java) ?: return
        manager.createNotificationChannel(
            NotificationChannel(NOTICES, ctx.getString(R.string.channel_notices), NotificationManager.IMPORTANCE_HIGH),
        )
        manager.createNotificationChannel(
            NotificationChannel(CALLS, ctx.getString(R.string.channel_calls), NotificationManager.IMPORTANCE_HIGH),
        )
    }
}
