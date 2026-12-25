package org.socialproduction.app

import android.content.Intent
import android.os.Bundle
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import org.socialproduction.app.help.HelpBridge
import org.socialproduction.app.help.HelpJob
import org.socialproduction.app.help.HelpWork
import org.socialproduction.app.push.PushBridge
import org.socialproduction.app.push.PushState
import org.socialproduction.app.push.Wakers

class MainActivity : TauriActivity() {
  private val edges by lazy { ScreenEdges(this) }

  override fun onCreate(savedInstanceState: Bundle?) {
    HelpWork.window = true
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    edges.start()
    keepLink(intent)
    Wakers.start(applicationContext)
    HelpJob.ensure(applicationContext)
  }

  override fun onDestroy() {
    if (isFinishing) HelpWork.closing(applicationContext)
    super.onDestroy()
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    keepLink(intent)
  }

  // Push (ADR 0150): the web app reads the notice key and token as window.SpPush.
  override fun onWebViewCreate(webView: WebView) {
    webView.addJavascriptInterface(PushBridge(this), "SpPush")
    webView.addJavascriptInterface(UpdateBridge(this), "SpUpdate")
    webView.addJavascriptInterface(HelpBridge(this), "SpHelp")
    webView.addJavascriptInterface(edges, "SpTheme")
    webView.addJavascriptInterface(BackButton(this, webView), "SpBack")
  }

  /** A tapped notification's link, for the web app to open. */
  private fun keepLink(intent: Intent?) {
    intent?.getStringExtra(LINK)?.let { PushState.setLink(applicationContext, it) }
  }

  companion object {
    const val LINK = "sp_link"
  }
}
