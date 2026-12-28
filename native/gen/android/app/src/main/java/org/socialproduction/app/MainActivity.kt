package org.socialproduction.app

import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import java.lang.ref.WeakReference
import org.socialproduction.app.help.HelpBridge
import org.socialproduction.app.help.HelpJob
import org.socialproduction.app.help.HelpWork
import org.socialproduction.app.push.CallNotification
import org.socialproduction.app.push.Calls
import org.socialproduction.app.push.PushBridge
import org.socialproduction.app.push.PushState

class MainActivity : TauriActivity() {
  private val edges by lazy { ScreenEdges(this) }

  override fun onCreate(savedInstanceState: Bundle?) {
    HelpWork.window = true
    here = WeakReference(this)
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    edges.start()
    keepLink(intent)
    keepCall(intent)
    HelpJob.ensure(applicationContext)
  }

  override fun onDestroy() {
    if (isFinishing) HelpWork.closing(applicationContext)
    super.onDestroy()
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    keepLink(intent)
    keepCall(intent)
  }

  override fun onStart() {
    super.onStart()
    visible = true
  }

  override fun onStop() {
    visible = false
    super.onStop()
  }

  // Push (ADR 0150): the web app reads the notice key and token as window.SpPush.
  override fun onWebViewCreate(webView: WebView) {
    webView.addJavascriptInterface(PushBridge(this), "SpPush")
    webView.addJavascriptInterface(UpdateBridge(this), "SpUpdate")
    webView.addJavascriptInterface(HelpBridge(this), "SpHelp")
    webView.addJavascriptInterface(CallSound(this), "SpSound")
    webView.addJavascriptInterface(edges, "SpTheme")
    webView.addJavascriptInterface(BackButton(this, webView), "SpBack")
    webView.addJavascriptInterface(NearbyBridge(this), "SpNearby")
    page = WeakReference(webView)
  }

  /** A tapped notification's link, for the web app to open. */
  private fun keepLink(intent: Intent?) {
    val link = intent?.getStringExtra(LINK) ?: return
    PushState.setLink(applicationContext, link)
    tell("sp-link")
  }

  /** A call's notification (ADR 0181) opened the app, by itself on a locked phone or by a tap. */
  private fun keepCall(intent: Intent?) {
    val id = intent?.getStringExtra(CallNotification.ID) ?: return
    if (intent.action == ANSWER_CALL) Calls.answer(applicationContext, id)
    if (Calls.waiting(applicationContext, id)) overLockScreen(true)
  }

  /** Show the app over the lock screen, awake, for as long as a call is on it. The page draws the
   *  call before anything else, and says when it is gone. */
  fun overLockScreen(on: Boolean) {
    val awake = WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
    if (on) window.addFlags(awake) else window.clearFlags(awake)
    if (Build.VERSION.SDK_INT >= 27) {
      setShowWhenLocked(on)
      setTurnScreenOn(on)
      return
    }
    @Suppress("DEPRECATION")
    val flags = WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
      WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
    if (on) window.addFlags(flags) else window.clearFlags(flags)
  }

  companion object {
    const val LINK = "sp_link"
    const val SHOW_CALL = "org.socialproduction.app.SHOW_CALL"
    const val ANSWER_CALL = "org.socialproduction.app.ANSWER_CALL"

    /** On the screen now: the page rings for a call itself. */
    @Volatile var visible = false
      private set

    private var page: WeakReference<WebView>? = null
    private var here: WeakReference<MainActivity>? = null

    /**
     * The app is still open behind a locked screen when a call comes in. Android then brings it to the
     * front but keeps it hidden, and says nothing to it (`onNewIntent`) until it shows: so it has to be
     * allowed over the lock screen before its notification asks for it. The page draws the call first;
     * one that doesn't answer isn't waited for. `still`: whether the call is waiting by then.
     */
    fun ringOverLock(still: () -> Boolean) {
      val activity = here?.get() ?: return
      val show = Runnable { if (still()) activity.overLockScreen(true) }
      val view = page?.get()
      activity.runOnUiThread {
        view?.evaluateJavascript("window.dispatchEvent(new Event('sp-call'))") { show.run() }
        activity.window.decorView.postDelayed(show, 700)
      }
    }

    /** The ringing ended without an answer here: nothing of the app may stay over the lock screen. */
    fun quietOverLock() {
      val activity = here?.get() ?: return
      activity.runOnUiThread { activity.overLockScreen(false) }
    }

    /** Tell the web app, if it is running, that something here changed. */
    fun tell(event: String) {
      val view = page?.get() ?: return
      view.post { view.evaluateJavascript("window.dispatchEvent(new Event('$event'))", null) }
    }
  }
}
