package org.socialproduction.app.push

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.Person
import androidx.core.graphics.drawable.IconCompat
import org.socialproduction.app.MainActivity
import org.socialproduction.app.R

/**
 * What a call looks and sounds like while the app is closed (ADR 0181): the system's own call
 * notification, with Answer and Decline, the phone's ringtone and vibration until it is dealt
 * with. While locked it opens the app's call screen over the lock screen. Where the phone doesn't
 * allow that (Android 14 and later), the system shows the same notification at the top of the
 * screen instead, and it rings the same. The system plays the sound, so it goes on if Android
 * stops the app meanwhile, and follows the phone's silent and do-not-disturb modes.
 */
object CallNotification {
    // A channel's sound can't be changed once it exists; the first one ("calls") had a short one.
    private const val CHANNEL = "incoming-calls"
    private const val FIRST_CHANNEL = "calls"
    private val VIBRATION = longArrayOf(0, 400, 200, 400, 2000)

    const val ID = "sp_call"
    const val DECLINE = "org.socialproduction.app.DECLINE_CALL"
    const val EXPIRED = "org.socialproduction.app.CALL_EXPIRED"

    fun tag(id: String) = "call:$id"

    fun ring(ctx: Context, id: String, name: String, face: String) {
        channel(ctx)
        val open = screen(ctx, id, answer = false)
        val picture = Face.round(face)
        val caller = Person.Builder().setName(name.ifEmpty { "?" }).setImportant(true)
            .setIcon(picture?.let(IconCompat::createWithBitmap)).build()
        val style = NotificationCompat.CallStyle.forIncomingCall(
            caller, told(ctx, id, DECLINE), screen(ctx, id, answer = true),
        )
        val notification = NotificationCompat.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setContentTitle(name)
            .setContentText(ctx.getString(R.string.push_call))
            .setStyle(style)
            .setLargeIcon(picture)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setSound(ringtone(), AudioManager.STREAM_RING)
            .setVibrate(VIBRATION)
            .setContentIntent(open)
            .setFullScreenIntent(open, true)
            .setDeleteIntent(told(ctx, id, EXPIRED))
            .setOngoing(true)
            .setAutoCancel(false)
            .setTimeoutAfter(Calls.RING_MS)
            .build()
        // Repeat the sound and the vibration until the notification goes.
        notification.flags = notification.flags or Notification.FLAG_INSISTENT
        post(ctx, tag(id), notification)
    }

    fun missed(ctx: Context, id: String, caller: Callers.Caller) {
        Notifier.channel(ctx)
        val link = "/messages?conversation=${Uri.encode(caller.chat)}"
        val notification = NotificationCompat.Builder(ctx, Notifier.NOTICES)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setContentTitle(caller.name)
            .setLargeIcon(Face.round(caller.face))
            .setContentText(ctx.getString(R.string.push_missed))
            .setCategory(NotificationCompat.CATEGORY_MISSED_CALL)
            .setContentIntent(Notifier.open(ctx, "missed:$id", link))
            .setOnlyAlertOnce(true)
            .setAutoCancel(true)
            .build()
        post(ctx, "missed:$id", notification)
    }

    private fun post(ctx: Context, tag: String, notification: Notification) {
        val manager = NotificationManagerCompat.from(ctx)
        if (manager.areNotificationsEnabled()) runCatching { manager.notify(tag, 0, notification) }
    }

    /** Opens the app on the call, over the lock screen if there is one. */
    private fun screen(ctx: Context, id: String, answer: Boolean): PendingIntent =
        PendingIntent.getActivity(
            ctx,
            id.hashCode(),
            Intent(ctx, MainActivity::class.java)
                // Two intents that differ only in their extras would be one and the same.
                .setAction(if (answer) MainActivity.ANSWER_CALL else MainActivity.SHOW_CALL)
                .putExtra(ID, id)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

    private fun told(ctx: Context, id: String, action: String): PendingIntent =
        PendingIntent.getBroadcast(
            ctx,
            id.hashCode(),
            Intent(ctx, CallReceiver::class.java).setAction(action).putExtra(ID, id),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

    private fun ringtone(): Uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)

    private fun channel(ctx: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val manager = ctx.getSystemService(NotificationManager::class.java) ?: return
        manager.deleteNotificationChannel(FIRST_CHANNEL)
        val channel = NotificationChannel(
            CHANNEL, ctx.getString(R.string.channel_calls), NotificationManager.IMPORTANCE_HIGH,
        )
        channel.setSound(
            ringtone(),
            AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build(),
        )
        channel.enableVibration(true)
        channel.vibrationPattern = VIBRATION
        channel.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        manager.createNotificationChannel(channel)
    }
}

/** The ring's Decline button, and its end when nobody picks up. */
class CallReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        val id = intent.getStringExtra(CallNotification.ID) ?: return
        when (intent.action) {
            CallNotification.DECLINE -> Calls.decline(ctx, id)
            CallNotification.EXPIRED -> Calls.expired(ctx, id)
        }
    }
}
