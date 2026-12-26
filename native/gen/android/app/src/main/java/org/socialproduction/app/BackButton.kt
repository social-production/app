package org.socialproduction.app

import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity

/**
 * Back closes what is open on the page (a photo, a sheet, a menu), then goes back a page, and
 * from the first page puts the app in the background. Left alone, Back with a photo open shut the
 * whole app down (seen on a real phone, 24 Dec 2026).
 */
class BackButton(private val activity: AppCompatActivity, private val webView: WebView) {
  private val callback = object : OnBackPressedCallback(true) {
    override fun handleOnBackPressed() {
      webView.evaluateJavascript("!!(window.spBack && window.spBack())") { closed ->
        if (closed == "true") return@evaluateJavascript
        if (webView.canGoBack()) webView.goBack() else activity.moveTaskToBack(true)
      }
    }
  }

  /**
   * The page has loaded (window.SpBack). Android asks the newest callback first, and wry and Tauri
   * add their own while the page is being made, so ours goes in last.
   */
  @JavascriptInterface
  fun ready() {
    activity.runOnUiThread {
      callback.remove()
      activity.onBackPressedDispatcher.addCallback(activity, callback)
    }
  }
}
