package org.socialproduction.app.push

import android.content.Context
import android.os.SystemClock
import androidx.core.app.NotificationManagerCompat
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions
import com.google.firebase.messaging.FirebaseMessaging
import org.socialproduction.app.BuildConfig
import org.unifiedpush.android.connector.UnifiedPush

/**
 * Starts whichever service wakes this phone (ADR 0150). Google's needs the app's Firebase
 * settings, set at build time from the owner's secrets; without them the app can still use
 * UnifiedPush. Nothing here is secret: the relays hold the sending keys.
 *
 * Nobody hands this phone an address before notifications are allowed, and it is given back when
 * they are turned off or the account leaves (ADR 0186).
 */
object Wakers {
    val googleReady: Boolean get() = BuildConfig.FCM_APP_ID.isNotEmpty()

    fun unifiedPushAvailable(ctx: Context): Boolean =
        runCatching { UnifiedPush.getDistributors(ctx).isNotEmpty() }.getOrDefault(false)

    /** Whether the phone shows this app's notifications (its own settings, and Android 13's question). */
    fun allowed(ctx: Context): Boolean = NotificationManagerCompat.from(ctx).areNotificationsEnabled()

    /** Get an address if notifications are allowed and there is none, or give it back if they
     *  aren't any more. The signed-in page asks for this as it looks (`PushBridge.state`). */
    fun follow(ctx: Context) {
        if (!allowed(ctx)) return stop(ctx)
        val now = SystemClock.elapsedRealtime()
        if (PushState.token(ctx) != null || now - tried < AGAIN_MS) return
        tried = now
        start(ctx)
    }

    private const val AGAIN_MS = 20_000L

    @Volatile private var tried = -AGAIN_MS

    /** Give the address back: Google (or the UnifiedPush app) stops taking notices for it. */
    fun stop(ctx: Context) {
        if (PushState.token(ctx) == null) return
        PushState.setToken(ctx, "", null)
        tried = -AGAIN_MS
        if (PushState.mode(ctx) == "unifiedpush") {
            runCatching { UnifiedPush.unregister(ctx) }
        } else {
            prepare(ctx)
            runCatching { FirebaseMessaging.getInstance().deleteToken() }
        }
    }

    private fun start(ctx: Context) {
        if (!allowed(ctx)) return
        if (PushState.mode(ctx) == "unifiedpush") startUnifiedPush(ctx) else startGoogle(ctx)
    }

    fun use(ctx: Context, mode: String) {
        if (mode == PushState.mode(ctx)) return start(ctx)
        PushState.setMode(ctx, mode)
        PushState.setToken(ctx, "", null)
        if (mode == "unifiedpush") {
            runCatching { FirebaseMessaging.getInstance().deleteToken() }
        } else {
            runCatching { UnifiedPush.unregister(ctx) }
        }
        start(ctx)
    }

    /** Give Firebase the app's settings, once per process. */
    fun prepare(ctx: Context) {
        if (!googleReady) return
        runCatching {
            if (FirebaseApp.getApps(ctx).isNotEmpty()) return
            val options = FirebaseOptions.Builder()
                .setApplicationId(BuildConfig.FCM_APP_ID)
                .setProjectId(BuildConfig.FCM_PROJECT_ID)
                .setApiKey(BuildConfig.FCM_API_KEY)
                .setGcmSenderId(BuildConfig.FCM_SENDER_ID)
                .build()
            FirebaseApp.initializeApp(ctx, options)
        }
    }

    private fun startGoogle(ctx: Context) {
        if (!googleReady) return
        prepare(ctx)
        runCatching {
            FirebaseMessaging.getInstance().token.addOnSuccessListener { token ->
                if (PushState.mode(ctx) == "fcm") PushState.setToken(ctx, "android", token)
            }
        }
    }

    private fun startUnifiedPush(ctx: Context) {
        val distributors = runCatching { UnifiedPush.getDistributors(ctx) }.getOrDefault(emptyList())
        if (distributors.isEmpty()) return
        if (UnifiedPush.getSavedDistributor(ctx) == null) {
            UnifiedPush.saveDistributor(ctx, distributors.first())
        }
        runCatching { UnifiedPush.register(ctx) }
    }
}
