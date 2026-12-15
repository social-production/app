package org.socialproduction.app.push

import android.Manifest
import android.app.Activity
import android.content.pm.PackageManager
import android.os.Build
import android.webkit.JavascriptInterface
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import org.json.JSONObject

/**
 * What the web app sees of push on Android, as `window.SpPush` (ADR 0150). It reads this
 * phone's notice key and token and registers them with the person's relays over the network
 * (`ui/src/lib/holo/nativePush.ts`); the phone itself only talks to Google or the distributor.
 */
class PushBridge(private val activity: Activity) {
    private val ctx = activity.applicationContext

    @JavascriptInterface
    fun state(): String {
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
            .put("allowed", allowed())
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
        if (Build.VERSION.SDK_INT < 33 || allowed()) return
        activity.runOnUiThread {
            ActivityCompat.requestPermissions(
                activity, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 7,
            )
        }
    }

    @JavascriptInterface
    fun takeLink(): String? = PushState.takeLink(ctx)

    private fun allowed(): Boolean =
        Build.VERSION.SDK_INT < 33 ||
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) ==
            PackageManager.PERMISSION_GRANTED
}
