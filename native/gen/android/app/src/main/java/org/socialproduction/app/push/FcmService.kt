package org.socialproduction.app.push

import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

/** Google's push (ADR 0150): a relay's data-only message wakes the app, which opens it here. */
class FcmService : FirebaseMessagingService() {
    override fun onCreate() {
        super.onCreate()
        // A push can start the app's process with no activity, which is what sets Firebase up.
        Wakers.prepare(applicationContext)
    }

    override fun onNewToken(token: String) {
        if (PushState.mode(this) != "fcm" || !Wakers.allowed(this)) return
        PushState.setToken(this, "android", token)
    }

    override fun onMessageReceived(message: RemoteMessage) {
        val d = message.data
        Notifier.wake(
            this,
            from = d["from"] ?: return,
            id = d["id"] ?: return,
            call = d["call"] == "1",
            nonce = d["nonce"] ?: return,
            data = d["data"] ?: return,
        )
    }
}
