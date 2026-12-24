package org.socialproduction.app

import android.app.Activity
import android.content.res.Configuration
import android.graphics.Color
import android.view.View
import android.webkit.JavascriptInterface
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

/**
 * Keeps the page clear of the clock, the camera hole, the navigation buttons and the keyboard.
 * Android draws an app behind all of them, and older web views don't tell the page where they are
 * (ADR 0179). The strips around the page take its colour; the page says when that is dark.
 */
class ScreenEdges(private val activity: Activity) {
  private val content: View = activity.findViewById(android.R.id.content)

  fun start() {
    val night = activity.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
    paint(night == Configuration.UI_MODE_NIGHT_YES)
    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
      val taken = insets.getInsets(
        WindowInsetsCompat.Type.systemBars() or
          WindowInsetsCompat.Type.displayCutout() or
          WindowInsetsCompat.Type.ime()
      )
      view.setPadding(taken.left, taken.top, taken.right, taken.bottom)
      WindowInsetsCompat.CONSUMED
    }
  }

  /** The person can choose a theme the phone doesn't use (window.SpTheme). */
  @JavascriptInterface
  fun dark(on: Boolean) {
    activity.runOnUiThread { paint(on) }
  }

  // The page's own backgrounds (ui/src/app.html's theme-color).
  private fun paint(dark: Boolean) {
    content.setBackgroundColor(Color.parseColor(if (dark) "#181a1b" else "#ffffff"))
    WindowCompat.getInsetsController(activity.window, content).apply {
      isAppearanceLightStatusBars = !dark
      isAppearanceLightNavigationBars = !dark
    }
  }
}
