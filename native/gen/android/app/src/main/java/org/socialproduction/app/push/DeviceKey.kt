package org.socialproduction.app.push

import android.content.Context
import android.util.Base64
import com.goterl.lazysodium.SodiumAndroid
import java.io.File
import java.security.SecureRandom
import org.json.JSONObject

/**
 * This phone's notice key (ADR 0150). A sender seals each notice to it, so relays, Google and
 * the UnifiedPush distributor pass on something they can't read; only this phone opens it.
 * The key never leaves the phone and isn't backed up (it lives in `noBackupFilesDir`).
 */
object DeviceKey {
    class Key(val id: String, val public: ByteArray, val secret: ByteArray)

    private val sodium by lazy { SodiumAndroid() }

    @Synchronized
    fun get(ctx: Context): Key {
        val file = File(ctx.noBackupFilesDir, "push-device-key")
        if (file.exists()) {
            val parts = file.readText().trim().split(' ')
            if (parts.size == 3) return Key(parts[0], unhex(parts[1]), unhex(parts[2]))
        }
        val public = ByteArray(32)
        val secret = ByteArray(64)
        sodium.crypto_sign_keypair(public, secret)
        val idBytes = ByteArray(5).also { SecureRandom().nextBytes(it) }
        val key = Key("and-${hex(idBytes)}", public, secret)
        file.writeText("${key.id} ${hex(public)} ${hex(secret)}")
        return key
    }

    /** Open a sealed notice from `from` (the sender's agent key); null if it isn't for us. */
    fun open(ctx: Context, from: String, nonce: String, data: String): JSONObject? {
        val key = get(ctx)
        val sender = b64(from)
        if (sender.size < 35) return null
        val senderCurve = ByteArray(32)
        val mineCurve = ByteArray(32)
        if (sodium.crypto_sign_ed25519_pk_to_curve25519(senderCurve, sender.copyOfRange(3, 35)) != 0) {
            return null
        }
        sodium.crypto_sign_ed25519_sk_to_curve25519(mineCurve, key.secret)
        val sealed = b64(data)
        if (sealed.size < 16) return null
        val plain = ByteArray(sealed.size - 16)
        val opened = sodium.crypto_box_open_easy(
            plain, sealed, sealed.size.toLong(), b64(nonce), senderCurve, mineCurve,
        )
        if (opened != 0) return null
        return runCatching { JSONObject(String(plain, Charsets.UTF_8)) }.getOrNull()
    }

    /** The public key as URL-safe base64, for the web app to put in the person's route. */
    fun publicB64(ctx: Context): String =
        Base64.encodeToString(get(ctx).public, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)

    private fun b64(text: String): ByteArray {
        val clean = text.replace('+', '-').replace('/', '_').trimEnd('=')
        return Base64.decode(clean, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
    }

    private fun hex(bytes: ByteArray) = bytes.joinToString("") { "%02x".format(it) }

    private fun unhex(text: String) =
        ByteArray(text.length / 2) { text.substring(it * 2, it * 2 + 2).toInt(16).toByte() }
}
