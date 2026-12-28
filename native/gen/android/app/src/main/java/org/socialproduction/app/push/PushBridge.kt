package org.socialproduction.app.push

import android.Manifest
import android.app.NotificationManager
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.webkit.JavascriptInterface
import androidx.core.app.ActivityCompat
import org.json.JSONObject
import org.socialproduction.app.MainActivity

/**
 * What the web app sees of push on Android, as `window.SpPush` (ADR 0150). It reads this
 * phone's notice key and token and registers them with the person's relays over the network
 * (`ui/src/lib/holo/nativePush.ts`); the phone itself only talks to Google or the distributor.
 */
class PushBridge(private val activity: MainActivity) {
    private val ctx = activity.applicationContext

    @JavascriptInterface
    fun state(): String {
        Wakers.follow(ctx)
        val key = DeviceKey.get(ctx)
        val token = PushState.token(ctx)
        return JSONObject()
            .put("device", key.id)
            .put("publicKey", DeviceKey.publicB64(ctx))
            .put("mode", PushState.mode(ctx))
            .put("platform", token?.first ?: JSONObject.NULL)
            .put("token", token?.second ?: JSONObject.NULL)
            .put("google", Wakers.googleReady)
            .put("unifiedPush", Wakers.unifiedPushAvailable(ctx))
            .put("allowed", Wakers.allowed(ctx))
            .put("fullScreen", fullScreenAllowed())
            .toString()
    }

    /** "fcm" or "unifiedpush" (Settings › Notifications). */
    @JavascriptInterface
    fun use(mode: String) {
        if (mode == "fcm" || mode == "unifiedpush") Wakers.use(ctx, mode)
    }

    /** Ask for the notification permission (Android 13 and later). */
    @JavascriptInterface
    fun ask() {
        if (Build.VERSION.SDK_INT < 33 || Wakers.allowed(ctx)) return
        activity.runOnUiThread {
            ActivityCompat.requestPermissions(
                activity, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 7,
            )
        }
    }

    /** The account leaves this phone (ADR 0186): its address goes too. */
    @JavascriptInterface
    fun forget() = Wakers.stop(ctx)

    @JavascriptInterface
    fun takeLink(): String? = PushState.takeLink(ctx)

    // Calls while the app is closed (ADR 0181): `ui/src/lib/holo/phoneCalls.ts`.

    @JavascriptInterface
    fun setCallers(list: String) = Callers.save(ctx, list)

    // Messages while the app is closed (ADR 0199): `ui/src/lib/holo/chatNotices.ts`.

    @JavascriptInterface
    fun setChats(list: String) = Chats.saveList(ctx, list)

    @JavascriptInterface
    fun setChoices(choices: String) = Chats.saveChoices(ctx, choices)

    @JavascriptInterface
    fun chatOpen(chats: String) = Chats.onScreen(ctx, chats)

    @JavascriptInterface
    fun call(): String? = Calls.json(ctx)

    @JavascriptInterface
    fun ringOver(id: String, live: Boolean) = Calls.ringOver(ctx, id, live)

    /** The call is off the screen (`over`: and has ended): the lock screen closes over the app. */
    @JavascriptInterface
    fun callGone(over: Boolean) {
        if (over) Calls.gone()
        activity.runOnUiThread { activity.overLockScreen(false) }
    }

    /** The system's page where calls are allowed to cover the lock screen (Android 14, later). */
    @JavascriptInterface
    fun askFullScreen() {
        if (Build.VERSION.SDK_INT < 34) return
        val page = Intent(
            Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:${ctx.packageName}"),
        )
        activity.runOnUiThread { runCatching { activity.startActivity(page) } }
    }

    private fun fullScreenAllowed(): Boolean =
        Build.VERSION.SDK_INT < 34 ||
            ctx.getSystemService(NotificationManager::class.java)?.canUseFullScreenIntent() != false
}
