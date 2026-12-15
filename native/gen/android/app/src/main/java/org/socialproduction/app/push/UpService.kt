package org.socialproduction.app.push

import org.json.JSONObject
import org.unifiedpush.android.connector.FailedReason
import org.unifiedpush.android.connector.PushService
import org.unifiedpush.android.connector.data.PushEndpoint
import org.unifiedpush.android.connector.data.PushMessage

/**
 * UnifiedPush (ADR 0150), for phones without Google's services: a distributor app (ntfy, for
 * one) keeps the connection, and any relay can push to it with Web Push. The endpoint is saved
 * as a Web Push subscription, which is what the relay expects for "unifiedpush".
 */
class UpService : PushService() {
    override fun onNewEndpoint(endpoint: PushEndpoint, instance: String) {
        val keys = endpoint.pubKeySet ?: return
        val subscription = JSONObject()
            .put("endpoint", endpoint.url)
            .put("keys", JSONObject().put("p256dh", keys.pubKey).put("auth", keys.auth))
        PushState.setToken(this, "unifiedpush", subscription.toString())
    }

    override fun onMessage(message: PushMessage, instance: String) {
        val relay = runCatching {
            JSONObject(String(message.content, Charsets.UTF_8)).getJSONObject("relay")
        }.getOrNull() ?: return
        Notifier.wake(
            this,
            from = relay.optString("from"),
            id = relay.optString("id"),
            call = relay.optBoolean("call"),
            nonce = relay.optString("nonce"),
            data = relay.optString("data"),
        )
    }

    override fun onRegistrationFailed(reason: FailedReason, instance: String) {
        PushState.setToken(this, "unifiedpush", null)
    }

    override fun onUnregistered(instance: String) {
        PushState.setToken(this, "unifiedpush", null)
    }
}
