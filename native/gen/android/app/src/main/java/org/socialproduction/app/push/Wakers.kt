package org.socialproduction.app.push

import android.content.Context
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions
import com.google.firebase.messaging.FirebaseMessaging
import org.socialproduction.app.BuildConfig
import org.unifiedpush.android.connector.UnifiedPush

/**
 * Starts whichever service wakes this phone (ADR 0150). Google's needs the app's Firebase
 * settings, set at build time from the owner's secrets; without them the app can still use
 * UnifiedPush. Nothing here is secret: the relays hold the sending keys.
 */
object Wakers {
    val googleReady: Boolean get() = BuildConfig.FCM_APP_ID.isNotEmpty()

    fun unifiedPushAvailable(ctx: Context): Boolean =
        runCatching { UnifiedPush.getDistributors(ctx).isNotEmpty() }.getOrDefault(false)

    fun start(ctx: Context) {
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
