package org.socialproduction.app

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.webkit.JavascriptInterface

/**
 * The app from the About page updates by downloading the newer one (ADR 0177). The phone's browser
 * fetches it and Android asks before installing. The page gets no say in which address opens.
 */
class UpdateBridge(private val activity: Activity) {
  @JavascriptInterface
  fun download() {
    activity.runOnUiThread {
      activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(APK)))
    }
  }

  companion object {
    const val APK =
      "https://github.com/social-production/app/releases/download/android-latest/social-production-android.apk"
  }
}
