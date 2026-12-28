package org.socialproduction.app

import android.content.pm.PackageManager
import android.os.Build
import android.webkit.JavascriptInterface
import androidx.core.app.ActivityCompat

/**
 * Android 17's permission to reach devices near this one, the guests of its hotspot included, as
 * `window.SpNearby` (ADR 0200, `ui/src/lib/holo/callDoors.ts`). Without it Android drops a call's
 * sound at the door (`native/hotspot`) and says nothing. Asked only in a call that has a door.
 */
class NearbyBridge(private val activity: MainActivity) {
    /** "not needed" before Android 17, else "allowed" or "refused" (also: not asked yet). */
    @JavascriptInterface
    fun state(): String {
        if (Build.VERSION.SDK_INT < 37) return "not needed"
        val given = activity.checkSelfPermission(NEARBY) == PackageManager.PERMISSION_GRANTED
        return if (given) "allowed" else "refused"
    }

    @JavascriptInterface
    fun ask() {
        if (state() != "refused") return
        activity.runOnUiThread { ActivityCompat.requestPermissions(activity, arrayOf(NEARBY), 8) }
    }

    private companion object {
        const val NEARBY = "android.permission.ACCESS_LOCAL_NETWORK"
    }
}
